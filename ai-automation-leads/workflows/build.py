"""Builds the two importable n8n workflow JSON files.

Run:  python3 build.py
Outputs: lead-finder.json, client-intake-form.json (next to this script).
Editing the JS here and re-running is easier than editing escaped JSON by hand.
"""
import json, os, uuid

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = "claude-haiku-5-5"


def nid():
    return str(uuid.uuid4())


def node(name, type_, version, pos, params, **extra):
    n = {"parameters": params, "id": nid(), "name": name, "type": type_,
         "typeVersion": version, "position": pos}
    n.update(extra)
    return n


def link(*names):
    """Linear connections a -> b -> c."""
    c = {}
    for a, b in zip(names, names[1:]):
        c.setdefault(a, {"main": [[]]})["main"][0].append({"node": b, "type": "main", "index": 0})
    return c


def claude_http(name, pos):
    """Gemini call (kept the old function name)."""
    return node(name, "n8n-nodes-base.httpRequest", 4.2, pos, {
        "method": "POST",
        "url": "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent",
        "authentication": "predefinedCredentialType",
        "nodeCredentialType": "googlePalmApi",
        "sendBody": True,
        "specifyBody": "json",
        "jsonBody": "={{ JSON.stringify($json.requestBody) }}",
        "options": {"batching": {"batch": {"batchSize": 1, "batchInterval": 5000}},
                    "timeout": 60000},
    }, retryOnFail=True, maxTries=3, waitBetweenTries=3000)


# ---------------------------------------------------------------- Lead finder
CONFIG_JS = r"""
// ============ عدّل هنا فقط / EDIT ONLY HERE ============
return [{ json: {
  myName: 'Ahmed',
  myServices: 'AI automation with n8n, AI agents & chatbots (WhatsApp/Telegram/Web), CRM & sales automation, document/data processing with LLMs, business process digital transformation',
  portfolioUrl: 'https://YOUR-PORTFOLIO-LINK',
  intakeFormUrl: 'https://YOUR-N8N-DOMAIN/form/ai-automation-request',
  serperApiKey: '',          // https://serper.dev  (2,500 free searches). Leave empty to skip Google/LinkedIn search
  lookbackHours: 30,         // only posts newer than this (Reddit / HN)
  minScore: 60,              // below this = not saved
  hotScore: 80,              // at or above = Telegram alert
  maxLeadsPerRun: 60,        // caps AI cost per run
  redditSubs: 'forhire+n8n+automation+zapier+nocode+smallbusiness+Entrepreneur+startups+SaaS+dubai+saudiarabia+UAE+Egypt+Kuwait+qatar',
  redditQuery: '(hiring OR "looking for" OR "need someone" OR "need help" OR "[task]") (automation OR automate OR n8n OR zapier OR make.com OR "ai agent" OR chatbot OR workflow OR "AI integration")',
  hnQueries: ['seeking freelancer automation', 'freelance n8n', 'need ai automation'],
  googleQueries: [
    // --- Egypt / Arabic market ---
    { market: 'Egypt/Arabic', q: 'site:linkedin.com/posts ("محتاج" OR "مطلوب" OR "نبحث عن" OR "عايزين") ("أتمتة" OR "n8n" OR "ذكاء اصطناعي" OR "شات بوت" OR "اوتوميشن")' },
    { market: 'Egypt/Arabic', q: 'site:mostaql.com/project ("أتمتة" OR "n8n" OR "Zapier" OR "شات بوت" OR "ذكاء اصطناعي" OR "بوت واتساب")' },
    { market: 'Egypt/Arabic', q: 'site:khamsat.com/community/requests ("أتمتة" OR "n8n" OR "بوت" OR "ذكاء اصطناعي")' },
    // --- Gulf ---
    { market: 'Gulf', q: 'site:linkedin.com/posts ("looking for" OR "hiring" OR "need") ("AI automation" OR "n8n" OR "AI agent" OR "workflow automation") ("Dubai" OR "Riyadh" OR "UAE" OR "KSA" OR "Saudi" OR "Qatar" OR "Kuwait" OR "Abu Dhabi")' },
    { market: 'Gulf', q: 'site:linkedin.com/jobs ("n8n" OR "AI automation" OR "automation specialist") ("Dubai" OR "Riyadh" OR "Abu Dhabi" OR "Doha" OR "Jeddah") (freelance OR contract OR remote)' },
    // --- Global ---
    { market: 'Global', q: 'site:linkedin.com/posts ("looking for" OR "need" OR "hiring") ("n8n expert" OR "automation expert" OR "make.com expert" OR "zapier expert" OR "AI automation agency")' },
    { market: 'Global', q: 'site:upwork.com/freelance-jobs ("n8n" OR "AI automation" OR "AI agent")' },
    { market: 'Global', q: '(site:x.com OR site:twitter.com) ("looking for" OR "hiring" OR "anyone know") ("n8n" OR "AI automation" OR "automation freelancer")' },
  ],
}}];
"""

FETCH_JS = r"""
const cfg = $('Config').first().json;
const helpers = this.helpers;
const since = Math.floor(Date.now() / 1000) - cfg.lookbackHours * 3600;
const UA = 'Mozilla/5.0 (lead-finder; n8n)';
const out = [];
const errors = [];

async function req(opts, label) {
  try { return await helpers.httpRequest({ json: true, timeout: 25000, ...opts }); }
  catch (e) { const body = e.response?.body ?? e.cause?.response?.data ?? e.description ?? ''; errors.push(`${label}: ${e.message} ${typeof body === 'string' ? body : JSON.stringify(body)}`.slice(0, 400)); return null; }
}

// 1) Reddit (global + Gulf/Egypt subreddits)
const rd = await req({ url: `https://www.reddit.com/r/${cfg.redditSubs}/search.json`,
  qs: { q: cfg.redditQuery, restrict_sr: 1, sort: 'new', t: 'week', limit: 75 },
  headers: { 'User-Agent': UA } }, 'reddit');
for (const c of rd?.data?.children ?? []) {
  const d = c.data;
  if (d.created_utc < since) continue;
  out.push({ source: `reddit/r/${d.subreddit}`, market: 'Global', title: d.title,
    text: (d.selftext || '').slice(0, 2500), url: `https://www.reddit.com${d.permalink}`,
    author: `u/${d.author}`, created: new Date(d.created_utc * 1000).toISOString() });
}

// 2) Hacker News (Algolia API, free, no key)
for (const q of cfg.hnQueries) {
  const hn = await req({ url: 'https://hn.algolia.com/api/v1/search_by_date',
    qs: { query: q, tags: 'comment', numericFilters: `created_at_i>${since}`, hitsPerPage: 30 } }, `hn:${q}`);
  for (const h of hn?.hits ?? []) {
    const text = (h.comment_text || '').replace(/<[^>]+>/g, ' ');
    out.push({ source: 'hackernews', market: 'Global', title: h.story_title || 'HN comment',
      text: text.slice(0, 2500), url: `https://news.ycombinator.com/item?id=${h.objectID}`,
      author: h.author, created: new Date(h.created_at_i * 1000).toISOString() });
  }
}

// 3) Google via Serper.dev -> LinkedIn posts, Mostaql, Khamsat, Upwork, X
if (cfg.serperApiKey) {
  for (const g of cfg.googleQueries) {
    const r = await req({ method: 'POST', url: 'https://google.serper.dev/search',
      headers: { 'X-API-KEY': cfg.serperApiKey, 'Content-Type': 'application/json' },
      body: { q: g.q, tbs: 'qdr:w' } }, `serper:${g.market}`);
    for (const o of r?.organic ?? []) {
      out.push({ source: ((o.link.match(/^https?:\/\/([^\/]+)/) || [])[1] || 'google').replace('www.', ''), market: g.market,
        title: o.title, text: o.snippet || '', url: o.link, author: '',
        created: o.date || '' });
    }
  }
}

return [{ json: { leads: out, errors, fetchedAt: new Date().toISOString() } }];
"""

DEDUPE_JS = r"""
const cfg = $('Config').first().json;
const { leads, errors } = $json;
// Remembers URLs between runs (works when the workflow is ACTIVE, not in manual test runs)
const store = $getWorkflowStaticData('global');
store.seen = store.seen || {};
const now = Date.now();
for (const [u, t] of Object.entries(store.seen)) if (now - t > 45 * 864e5) delete store.seen[u];

const fresh = [];
const local = new Set();
for (const l of leads) {
  const key = l.url.split('?')[0];
  if (store.seen[key] || local.has(key)) continue;
  if ((l.title + l.text).trim().length < 25) continue;
  local.add(key);
  store.seen[key] = now;
  fresh.push(l);
}
if (errors.length) console.log('Source errors:', errors);
return fresh.slice(0, cfg.maxLeadsPerRun).map(l => ({ json: l }));
"""

BUILD_PROMPT_JS = r"""
const cfg = $('Config').first().json;
const system = `You qualify sales leads for a freelance AI-automation consultant.
Consultant services: ${cfg.myServices}.
Decide if the post is from someone who NEEDS / wants to HIRE / pay for automation, AI, chatbot, workflow or digital-transformation work
(a real potential client). Posts by freelancers offering services, tutorials, news, or job seekers are NOT leads.
Reply with ONLY a JSON object, no markdown:
{"is_lead": boolean,
 "score": 0-100 (budget signals, urgency, clarity, fit with services),
 "market": "Egypt" | "Gulf" | "Global",
 "language": "ar" | "en",
 "client_need": "one sentence describing what they need",
 "suggested_offer": "which of the consultant's services to pitch + a quick solution idea",
 "outreach_message": "a short, human, non-salesy first message (max 90 words) in the SAME language/dialect as the post (Egyptian Arabic for Egypt, Gulf-friendly Arabic for Gulf, English otherwise). Reference their exact problem, propose one concrete idea, end with a soft question. No emojis spam."}`;
return $input.all().map(i => {
  const l = i.json;
  const user = `Source: ${l.source}\nMarket hint: ${l.market}\nTitle: ${l.title}\nAuthor: ${l.author}\nURL: ${l.url}\n\nPost:\n${l.text}`;
  return { json: { ...l, requestBody: { systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 2048, temperature: 0.4 } } } };
});
""".replace("__MODEL__", MODEL)

PARSE_JS = r"""
const src = $('Build AI Prompt').all();
return $input.all().map((item, i) => {
  const lead = src[i].json;
  const txt = (item.json.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
  let ai = {};
  try { ai = JSON.parse(txt.match(/\{[\s\S]*\}/)[0]); } catch (e) { ai = { is_lead: false, score: 0, client_need: 'parse error' }; }
  return { json: {
    found_at: new Date().toISOString().slice(0, 16).replace('T', ' '),
    score: Number(ai.score) || 0,
    is_lead: !!ai.is_lead,
    market: ai.market || lead.market,
    language: ai.language || '',
    source: lead.source,
    title: lead.title,
    client_need: ai.client_need || '',
    suggested_offer: ai.suggested_offer || '',
    outreach_message: ai.outreach_message || '',
    url: lead.url,
    author: lead.author,
    posted_at: lead.created,
    status: 'New',
    notes: '',
  }};
});
"""

cfg_node = node("Config", "n8n-nodes-base.code", 2, [220, 300], {"jsCode": CONFIG_JS.strip()})
lead_nodes = [
    node("Every day 9 AM", "n8n-nodes-base.scheduleTrigger", 1.2, [0, 300],
         {"rule": {"interval": [{"triggerAtHour": 9}]}}),
    cfg_node,
    node("Fetch Leads (Reddit, HN, Google/LinkedIn)", "n8n-nodes-base.code", 2, [440, 300],
         {"jsCode": FETCH_JS.strip()}),
    node("Dedupe + New Only", "n8n-nodes-base.code", 2, [660, 300], {"jsCode": DEDUPE_JS.strip()},
         alwaysOutputData=False),
    node("Build AI Prompt", "n8n-nodes-base.code", 2, [880, 300], {"jsCode": BUILD_PROMPT_JS.strip()}),
    claude_http("Gemini: Qualify Lead", [1100, 300]),
    node("Parse AI Result", "n8n-nodes-base.code", 2, [1320, 300], {"jsCode": PARSE_JS.strip()}),
    node("Good Leads Only", "n8n-nodes-base.filter", 2.2, [1540, 300], {
        "conditions": {"options": {"caseSensitive": True, "typeValidation": "loose", "version": 2},
                       "combinator": "and",
                       "conditions": [
                           {"id": nid(), "leftValue": "={{ $json.is_lead }}", "rightValue": True,
                            "operator": {"type": "boolean", "operation": "true", "singleValue": True}},
                           {"id": nid(), "leftValue": "={{ $json.score }}",
                            "rightValue": "={{ $('Config').first().json.minScore }}",
                            "operator": {"type": "number", "operation": "gte"}}]},
        "looseTypeValidation": True, "options": {}}),
    node("Save to Google Sheet (Leads)", "n8n-nodes-base.googleSheets", 4.5, [1760, 300], {
        "operation": "append",
        "documentId": {"__rl": True, "mode": "url", "value": "https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID"},
        "sheetName": {"__rl": True, "mode": "name", "value": "Leads"},
        "columns": {"mappingMode": "autoMapInputData", "value": {}, "matchingColumns": [], "schema": []},
        "options": {}}),
    node("Hot Lead?", "n8n-nodes-base.if", 2.2, [1980, 300], {
        "conditions": {"options": {"caseSensitive": True, "typeValidation": "loose", "version": 2},
                       "combinator": "and",
                       "conditions": [{"id": nid(), "leftValue": "={{ $json.score }}",
                                       "rightValue": "={{ $('Config').first().json.hotScore }}",
                                       "operator": {"type": "number", "operation": "gte"}}]},
        "looseTypeValidation": True, "options": {}}),
    node("Telegram Alert", "n8n-nodes-base.telegram", 1.2, [2200, 200], {
        "chatId": "YOUR_TELEGRAM_CHAT_ID",
        "text": "=🔥 Hot lead ({{ $json.score }}/100) — {{ $json.market }}\n\n{{ $json.title }}\n\nNeed: {{ $json.client_need }}\nPitch: {{ $json.suggested_offer }}\n\nDraft message:\n{{ $json.outreach_message }}\n\n{{ $json.url }}",
        "additionalFields": {"appendAttribution": False, "disable_web_page_preview": True}}),
]
lead_conn = link("Every day 9 AM", "Config", "Fetch Leads (Reddit, HN, Google/LinkedIn)",
                 "Dedupe + New Only", "Build AI Prompt", "Gemini: Qualify Lead", "Parse AI Result",
                 "Good Leads Only", "Save to Google Sheet (Leads)", "Hot Lead?")
lead_conn["Hot Lead?"] = {"main": [[{"node": "Telegram Alert", "type": "main", "index": 0}], []]}

lead_wf = {"name": "AI Automation — Lead Finder (Egypt / Gulf / Global)", "nodes": lead_nodes,
           "connections": lead_conn, "settings": {"executionOrder": "v1", "timezone": "Africa/Cairo"},
           "pinData": {}}

# ---------------------------------------------------------------- Intake form
def f(label, type_="text", required=False, placeholder="", options=None, multi=False):
    d = {"fieldLabel": label, "fieldType": type_, "requiredField": required}
    if placeholder:
        d["placeholder"] = placeholder
    if options:
        d["fieldOptions"] = {"values": [{"option": o} for o in options]}
        if multi:
            d["multiselect"] = True
    return d

FIELDS = [
    f("الاسم / Full name", required=True),
    f("اسم الشركة / Company", placeholder="اختياري / optional"),
    f("الإيميل / Email", "email", True),
    f("واتساب / WhatsApp (with country code)", placeholder="+20 / +966 / +971 ..."),
    f("الدولة / Country", "dropdown", True, options=["Egypt", "Saudi Arabia", "UAE", "Kuwait", "Qatar", "Bahrain", "Oman", "Other"]),
    f("المجال / Industry", "dropdown", True, options=["E-commerce", "Real estate", "Healthcare / Clinics", "Education", "Marketing agency", "Restaurants / F&B", "Logistics", "Finance / Accounting", "SaaS / Tech", "Other"]),
    f("إيه الخدمة اللي محتاجها؟ / What do you need?", "dropdown", True, multi=True, options=[
        "Workflow automation (n8n / Make / Zapier)", "AI chatbot / AI agent (WhatsApp, Web, Telegram)",
        "CRM & sales automation", "Document / data processing with AI", "Reports & dashboards automation",
        "Full digital transformation plan", "Not sure — need consultation"]),
    f("الأدوات اللي بتستخدمها حاليًا / Tools you use today", "dropdown", multi=True, options=[
        "Google Workspace", "Microsoft 365", "Excel / Sheets", "WhatsApp Business", "HubSpot", "Zoho",
        "Salesforce", "Odoo", "Shopify / Salla / Zid", "Notion", "Slack", "Other"]),
    f("اشرح المشكلة أو العملية اللي عايز تأتمتها / Describe the process to automate", "textarea", True,
      "مثال: بنرد على 200 رسالة واتساب يوميًا يدويًا وبننقل الطلبات لشيت..."),
    f("كام ساعة في الأسبوع بتضيع في الشغل ده؟ / Hours per week spent on it", "number"),
    f("الميزانية / Budget (USD)", "dropdown", True, options=["< $300", "$300 – $1,000", "$1,000 – $3,000", "$3,000 – $10,000", "$10,000+", "Monthly retainer", "Not sure yet"]),
    f("الوقت المطلوب / Timeline", "dropdown", True, options=["ASAP (this week)", "Within 2 weeks", "Within a month", "Just exploring"]),
    f("تحب نبعتلك إيه؟ / What would you like from us?", "dropdown", True, multi=True, options=[
        "Portfolio & case studies", "Free 30-min consultation call", "Proposal with price & timeline", "Demo of a similar solution"]),
    f("ملفات أو أمثلة / Attach files (optional)", "file"),
    f("عرفتنا منين؟ / How did you hear about us?", "dropdown", options=["LinkedIn", "Facebook", "Instagram", "WhatsApp", "Referral", "Mostaql / Khamsat", "Upwork", "Google", "Other"]),
]

INTAKE_PREP_JS = r"""
const v = $json;
const pick = (k) => Object.keys(v).find(x => x.startsWith(k));
const g = (k) => { const key = pick(k); const val = key ? v[key] : ''; return Array.isArray(val) ? val.join(', ') : (val ?? ''); };
const req = {
  name: g('الاسم'), company: g('اسم الشركة'), email: g('الإيميل'), whatsapp: g('واتساب'),
  country: g('الدولة'), industry: g('المجال'), services: g('إيه الخدمة'), tools: g('الأدوات'),
  problem: g('اشرح المشكلة'), hours_per_week: g('كام ساعة'), budget: g('الميزانية'),
  timeline: g('الوقت المطلوب'), wants: g('تحب نبعتلك'), source: g('عرفتنا منين'),
  submitted_at: v.submittedAt || new Date().toISOString(),
};
const system = `You are the assistant of a freelance AI-automation consultant. Analyse a client intake request.
Return ONLY JSON, no markdown:
{"summary": "2 sentences",
 "proposed_solution": "concrete solution: which tools (n8n, AI model, WhatsApp API, CRM...) and the main workflow steps",
 "complexity": "Low" | "Medium" | "High",
 "estimated_hours": number,
 "suggested_price_usd": "range, consistent with the client's budget and market",
 "priority": "Hot" | "Warm" | "Cold",
 "questions_to_ask": ["up to 4 discovery questions"],
 "client_email_reply": "warm reply in the client's language (Arabic if from Egypt/Gulf and wrote in Arabic, else English): thank them, restate their need in one line, give one quick-win idea, propose a call. Max 120 words."}`;
return [{ json: { ...req, requestBody: { systemInstruction: { parts: [{ text: system }] },
  contents: [{ role: 'user', parts: [{ text: JSON.stringify(req, null, 2) }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 2048, temperature: 0.4 } } } }];
""".replace("__MODEL__", MODEL)

INTAKE_PARSE_JS = r"""
const req = $('Prepare Request').first().json;
const txt = ($json.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
let ai = {};
try { ai = JSON.parse(txt.match(/\{[\s\S]*\}/)[0]); } catch (e) { ai = { summary: 'AI parse error', priority: 'Warm' }; }
const { requestBody, ...client } = req;
return [{ json: { ...client,
  ai_summary: ai.summary || '', proposed_solution: ai.proposed_solution || '',
  complexity: ai.complexity || '', estimated_hours: ai.estimated_hours || '',
  suggested_price_usd: ai.suggested_price_usd || '', priority: ai.priority || 'Warm',
  questions_to_ask: (ai.questions_to_ask || []).join(' | '),
  client_email_reply: ai.client_email_reply || '', status: 'New' } }];
"""

intake_nodes = [
    node("Client Request Form", "n8n-nodes-base.formTrigger", 2.2, [0, 300], {
        "formTitle": "طلب خدمة أتمتة وذكاء اصطناعي | AI Automation Request",
        "formDescription": "اكتب لنا احتياجك وهنرد عليك خلال 24 ساعة بفكرة حل + البورتفوليو + عرض سعر مبدئي.\nTell us what you need — you'll get a solution idea, portfolio and an initial quote within 24 hours.",
        "formFields": {"values": FIELDS},
        "responseMode": "onReceived",
        "options": {"appendAttribution": False, "path": "ai-automation-request",
                    "buttonLabel": "إرسال / Submit",
                    "respondWithOptions": {"values": {"formSubmittedText": "شكرًا! استلمنا طلبك وهنتواصل معاك خلال 24 ساعة ✅ | Thanks! We'll get back to you within 24 hours."}}},
    }, webhookId=nid()),
    node("Prepare Request", "n8n-nodes-base.code", 2, [220, 300], {"jsCode": INTAKE_PREP_JS.strip()}),
    claude_http("Gemini: Analyse Request", [440, 300]),
    node("Parse Analysis", "n8n-nodes-base.code", 2, [660, 300], {"jsCode": INTAKE_PARSE_JS.strip()}),
    node("Save to Google Sheet (Requests)", "n8n-nodes-base.googleSheets", 4.5, [880, 300], {
        "operation": "append",
        "documentId": {"__rl": True, "mode": "url", "value": "https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID"},
        "sheetName": {"__rl": True, "mode": "name", "value": "Requests"},
        "columns": {"mappingMode": "autoMapInputData", "value": {}, "matchingColumns": [], "schema": []},
        "options": {}}),
    node("Telegram: New Request", "n8n-nodes-base.telegram", 1.2, [1100, 200], {
        "chatId": "YOUR_TELEGRAM_CHAT_ID",
        "text": "=📥 New client request — {{ $json.priority }}\n{{ $json.name }} ({{ $json.company }}) — {{ $json.country }}\nBudget: {{ $json.budget }} | Timeline: {{ $json.timeline }}\nWants: {{ $json.wants }}\n\n{{ $json.ai_summary }}\n\nSolution: {{ $json.proposed_solution }}\nPrice idea: {{ $json.suggested_price_usd }}\n📧 {{ $json.email }}  📱 {{ $json.whatsapp }}",
        "additionalFields": {"appendAttribution": False}}),
    node("Email Client (auto-reply)", "n8n-nodes-base.gmail", 2.1, [1100, 400], {
        "sendTo": "={{ $json.email }}",
        "subject": "=Re: Your automation request — {{ $json.company || $json.name }}",
        "emailType": "text",
        "message": "={{ $json.client_email_reply }}\n\nPortfolio & case studies: https://YOUR-PORTFOLIO-LINK\nBook a call: https://YOUR-CALENDLY-LINK\n\n— Ahmed",
        "options": {"appendAttribution": False}}),
]
intake_conn = link("Client Request Form", "Prepare Request", "Gemini: Analyse Request",
                   "Parse Analysis", "Save to Google Sheet (Requests)")
intake_conn["Save to Google Sheet (Requests)"] = {"main": [[
    {"node": "Telegram: New Request", "type": "main", "index": 0},
    {"node": "Email Client (auto-reply)", "type": "main", "index": 0}]]}

intake_wf = {"name": "AI Automation — Client Intake Form", "nodes": intake_nodes,
             "connections": intake_conn, "settings": {"executionOrder": "v1"}, "pinData": {}}

for fname, wf in [("lead-finder.json", lead_wf), ("client-intake-form.json", intake_wf)]:
    with open(os.path.join(HERE, fname), "w", encoding="utf-8") as fh:
        json.dump(wf, fh, ensure_ascii=False, indent=2)
    print("wrote", fname, len(wf["nodes"]), "nodes")
