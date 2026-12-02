import { workflow, node, trigger, sticky, ifElse, newCredential, expr } from '@n8n/workflow-sdk';

const dailyTrigger = trigger({
  type: 'n8n-nodes-base.scheduleTrigger', version: 1.2,
  config: { name: 'Every day 9 AM', position: [0, 300], parameters: { rule: { interval: [{ triggerAtHour: 9 }] } } },
  output: [{}]
});
const config = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: "Config", position: [220, 300], parameters: { jsCode: "// ============ \u0639\u062f\u0651\u0644 \u0647\u0646\u0627 \u0641\u0642\u0637 / EDIT ONLY HERE ============\nreturn [{ json: {\n  myName: 'Ahmed',\n  myServices: 'AI automation with n8n, AI agents & chatbots (WhatsApp/Telegram/Web), CRM & sales automation, document/data processing with LLMs, business process digital transformation',\n  portfolioUrl: 'https://YOUR-PORTFOLIO-LINK',\n  intakeFormUrl: 'https://YOUR-N8N-DOMAIN/form/ai-automation-request',\n  serperApiKey: '',          // https://serper.dev  (2,500 free searches). Leave empty to skip Google/LinkedIn search\n  lookbackHours: 30,         // only posts newer than this (Reddit / HN)\n  minScore: 60,              // below this = not saved\n  hotScore: 80,              // at or above = Telegram alert\n  maxLeadsPerRun: 60,        // caps AI cost per run\n  redditSubs: 'forhire+n8n+automation+zapier+nocode+smallbusiness+Entrepreneur+startups+SaaS+dubai+saudiarabia+UAE+Egypt+Kuwait+qatar',\n  redditQuery: '(hiring OR \"looking for\" OR \"need someone\" OR \"need help\" OR \"[task]\") (automation OR automate OR n8n OR zapier OR make.com OR \"ai agent\" OR chatbot OR workflow OR \"AI integration\")',\n  hnQueries: ['seeking freelancer automation', 'freelance n8n', 'need ai automation'],\n  googleQueries: [\n    // --- Egypt / Arabic market ---\n    { market: 'Egypt/Arabic', q: 'site:linkedin.com/posts (\"\u0645\u062d\u062a\u0627\u062c\" OR \"\u0645\u0637\u0644\u0648\u0628\" OR \"\u0646\u0628\u062d\u062b \u0639\u0646\" OR \"\u0639\u0627\u064a\u0632\u064a\u0646\") (\"\u0623\u062a\u0645\u062a\u0629\" OR \"n8n\" OR \"\u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064a\" OR \"\u0634\u0627\u062a \u0628\u0648\u062a\" OR \"\u0627\u0648\u062a\u0648\u0645\u064a\u0634\u0646\")' },\n    { market: 'Egypt/Arabic', q: 'site:mostaql.com/project (\"\u0623\u062a\u0645\u062a\u0629\" OR \"n8n\" OR \"Zapier\" OR \"\u0634\u0627\u062a \u0628\u0648\u062a\" OR \"\u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064a\" OR \"\u0628\u0648\u062a \u0648\u0627\u062a\u0633\u0627\u0628\")' },\n    { market: 'Egypt/Arabic', q: 'site:khamsat.com/community/requests (\"\u0623\u062a\u0645\u062a\u0629\" OR \"n8n\" OR \"\u0628\u0648\u062a\" OR \"\u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064a\")' },\n    // --- Gulf ---\n    { market: 'Gulf', q: 'site:linkedin.com/posts (\"looking for\" OR \"hiring\" OR \"need\") (\"AI automation\" OR \"n8n\" OR \"AI agent\" OR \"workflow automation\") (\"Dubai\" OR \"Riyadh\" OR \"UAE\" OR \"KSA\" OR \"Saudi\" OR \"Qatar\" OR \"Kuwait\" OR \"Abu Dhabi\")' },\n    { market: 'Gulf', q: 'site:linkedin.com/jobs (\"n8n\" OR \"AI automation\" OR \"automation specialist\") (\"Dubai\" OR \"Riyadh\" OR \"Abu Dhabi\" OR \"Doha\" OR \"Jeddah\") (freelance OR contract OR remote)' },\n    // --- Global ---\n    { market: 'Global', q: 'site:linkedin.com/posts (\"looking for\" OR \"need\" OR \"hiring\") (\"n8n expert\" OR \"automation expert\" OR \"make.com expert\" OR \"zapier expert\" OR \"AI automation agency\")' },\n    { market: 'Global', q: 'site:upwork.com/freelance-jobs (\"n8n\" OR \"AI automation\" OR \"AI agent\")' },\n    { market: 'Global', q: '(site:x.com OR site:twitter.com) (\"looking for\" OR \"hiring\" OR \"anyone know\") (\"n8n\" OR \"AI automation\" OR \"automation freelancer\")' },\n  ],\n}}];" } },
  output: [{ myServices: 'AI automation', minScore: 60, hotScore: 80 }]
});
const fetchLeads = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: "Fetch Leads (Reddit, HN, Google/LinkedIn)", position: [440, 300], parameters: { jsCode: "const cfg = $('Config').first().json;\nconst helpers = this.helpers;\nconst since = Math.floor(Date.now() / 1000) - cfg.lookbackHours * 3600;\nconst UA = 'Mozilla/5.0 (lead-finder; n8n)';\nconst out = [];\nconst errors = [];\n\nasync function req(opts, label) {\n  try { return await helpers.httpRequest({ json: true, timeout: 25000, ...opts }); }\n  catch (e) { const body = e.response?.body ?? e.cause?.response?.data ?? e.description ?? ''; errors.push(`${label}: ${e.message} ${typeof body === 'string' ? body : JSON.stringify(body)}`.slice(0, 400)); return null; }\n}\n\n// 1) Reddit (global + Gulf/Egypt subreddits)\nconst rd = await req({ url: `https://www.reddit.com/r/${cfg.redditSubs}/search.json`,\n  qs: { q: cfg.redditQuery, restrict_sr: 1, sort: 'new', t: 'week', limit: 75 },\n  headers: { 'User-Agent': UA } }, 'reddit');\nfor (const c of rd?.data?.children ?? []) {\n  const d = c.data;\n  if (d.created_utc < since) continue;\n  out.push({ source: `reddit/r/${d.subreddit}`, market: 'Global', title: d.title,\n    text: (d.selftext || '').slice(0, 2500), url: `https://www.reddit.com${d.permalink}`,\n    author: `u/${d.author}`, created: new Date(d.created_utc * 1000).toISOString() });\n}\n\n// 2) Hacker News (Algolia API, free, no key)\nfor (const q of cfg.hnQueries) {\n  const hn = await req({ url: 'https://hn.algolia.com/api/v1/search_by_date',\n    qs: { query: q, tags: 'comment', numericFilters: `created_at_i>${since}`, hitsPerPage: 30 } }, `hn:${q}`);\n  for (const h of hn?.hits ?? []) {\n    const text = (h.comment_text || '').replace(/<[^>]+>/g, ' ');\n    out.push({ source: 'hackernews', market: 'Global', title: h.story_title || 'HN comment',\n      text: text.slice(0, 2500), url: `https://news.ycombinator.com/item?id=${h.objectID}`,\n      author: h.author, created: new Date(h.created_at_i * 1000).toISOString() });\n  }\n}\n\n// 3) Google via Serper.dev -> LinkedIn posts, Mostaql, Khamsat, Upwork, X\nif (cfg.serperApiKey) {\n  for (const g of cfg.googleQueries) {\n    const r = await req({ method: 'POST', url: 'https://google.serper.dev/search',\n      headers: { 'X-API-KEY': cfg.serperApiKey, 'Content-Type': 'application/json' },\n      body: { q: g.q, tbs: 'qdr:w' } }, `serper:${g.market}`);\n    for (const o of r?.organic ?? []) {\n      out.push({ source: ((o.link.match(/^https?:\\/\\/([^\\/]+)/) || [])[1] || 'google').replace('www.', ''), market: g.market,\n        title: o.title, text: o.snippet || '', url: o.link, author: '',\n        created: o.date || '' });\n    }\n  }\n}\n\nreturn [{ json: { leads: out, errors, fetchedAt: new Date().toISOString() } }];" } },
  output: [{ leads: [], errors: [] }]
});
const dedupe = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: "Dedupe + New Only", position: [660, 300], parameters: { jsCode: "const cfg = $('Config').first().json;\nconst { leads, errors } = $json;\n// Remembers URLs between runs (works when the workflow is ACTIVE, not in manual test runs)\nconst store = $getWorkflowStaticData('global');\nstore.seen = store.seen || {};\nconst now = Date.now();\nfor (const [u, t] of Object.entries(store.seen)) if (now - t > 45 * 864e5) delete store.seen[u];\n\nconst fresh = [];\nconst local = new Set();\nfor (const l of leads) {\n  const key = l.url.split('?')[0];\n  if (store.seen[key] || local.has(key)) continue;\n  if ((l.title + l.text).trim().length < 25) continue;\n  local.add(key);\n  store.seen[key] = now;\n  fresh.push(l);\n}\nif (errors.length) console.log('Source errors:', errors);\nreturn fresh.slice(0, cfg.maxLeadsPerRun).map(l => ({ json: l }));" } },
  output: [{ source: 'reddit/r/forhire', market: 'Global', title: '[Hiring] n8n expert', text: 'Need automation', url: 'https://reddit.com/x', author: 'u/x', created: '2026-12-01' }]
});
const buildPrompt = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: "Build AI Prompt", position: [880, 300], parameters: { jsCode: "const cfg = $('Config').first().json;\nconst system = `You qualify sales leads for a freelance AI-automation consultant.\nConsultant services: ${cfg.myServices}.\nDecide if the post is from someone who NEEDS / wants to HIRE / pay for automation, AI, chatbot, workflow or digital-transformation work\n(a real potential client). Posts by freelancers offering services, tutorials, news, or job seekers are NOT leads.\nReply with ONLY a JSON object, no markdown:\n{\"is_lead\": boolean,\n \"score\": 0-100 (budget signals, urgency, clarity, fit with services),\n \"market\": \"Egypt\" | \"Gulf\" | \"Global\",\n \"language\": \"ar\" | \"en\",\n \"client_need\": \"one sentence describing what they need\",\n \"suggested_offer\": \"which of the consultant's services to pitch + a quick solution idea\",\n \"outreach_message\": \"a short, human, non-salesy first message (max 90 words) in the SAME language/dialect as the post (Egyptian Arabic for Egypt, Gulf-friendly Arabic for Gulf, English otherwise). Reference their exact problem, propose one concrete idea, end with a soft question. No emojis spam.\"}`;\nreturn $input.all().map(i => {\n  const l = i.json;\n  const user = `Source: ${l.source}\\nMarket hint: ${l.market}\\nTitle: ${l.title}\\nAuthor: ${l.author}\\nURL: ${l.url}\\n\\nPost:\\n${l.text}`;\n  return { json: { ...l, requestBody: { systemInstruction: { parts: [{ text: system }] },\n    contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 2048, temperature: 0.4 } } } };\n});" } },
  output: [{ source: 'reddit/r/forhire', market: 'Global', title: '[Hiring] n8n expert', text: 'Need automation', url: 'https://reddit.com/x', author: 'u/x', created: '2026-12-01' }]
});
const qualify = node({
  type: 'n8n-nodes-base.httpRequest', version: 4.5,
  config: {
    name: "Claude: Qualify Lead", position: [1100, 300], retryOnFail: true, maxTries: 3, waitBetweenTries: 3000,
    parameters: {
      method: 'POST', url: 'https://api.anthropic.com/v1/messages',
      authentication: 'predefinedCredentialType', nodeCredentialType: 'anthropicApi',
      sendHeaders: true,
      headerParameters: { parameters: [{ name: 'anthropic-version', value: '2023-06-01' }] },
      sendBody: true, contentType: 'json', specifyBody: 'json',
      jsonBody: expr('{{ JSON.stringify($json.requestBody) }}'),
      options: { batching: { batch: { batchSize: 5, batchInterval: 1500 } }, timeout: 60000 }
    },
    credentials: { anthropicApi: { id: 'RW3lYgWRSOQsYle5', name: 'Gear Z' } }
  },
  output: [{ content: [{ type: 'text', text: '{"is_lead": true}' }] }]
});
const parseAi = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: "Parse AI Result", position: [1320, 300], parameters: { jsCode: "const src = $('Build AI Prompt').all();\nreturn $input.all().map((item, i) => {\n  const lead = src[i].json;\n  const txt = (item.json.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');\n  let ai = {};\n  try { ai = JSON.parse(txt.match(/\\{[\\s\\S]*\\}/)[0]); } catch (e) { ai = { is_lead: false, score: 0, client_need: 'parse error' }; }\n  return { json: {\n    found_at: new Date().toISOString().slice(0, 16).replace('T', ' '),\n    score: Number(ai.score) || 0,\n    is_lead: !!ai.is_lead,\n    market: ai.market || lead.market,\n    language: ai.language || '',\n    source: lead.source,\n    title: lead.title,\n    client_need: ai.client_need || '',\n    suggested_offer: ai.suggested_offer || '',\n    outreach_message: ai.outreach_message || '',\n    url: lead.url,\n    author: lead.author,\n    posted_at: lead.created,\n    status: 'New',\n    notes: '',\n  }};\n});" } },
  output: [{ found_at: '2026-12-02 09:00', score: 85, is_lead: true, market: 'Global', language: 'en', source: 'reddit/r/forhire', title: '[Hiring] n8n expert', client_need: 'Automate CRM', suggested_offer: 'CRM automation', outreach_message: 'Hi...', url: 'https://reddit.com/x', author: 'u/x', posted_at: '2026-12-01', status: 'New', notes: '' }]
});
const goodLeads = node({
  type: 'n8n-nodes-base.filter', version: 2.2,
  config: { name: 'Good Leads Only', position: [1540, 300], parameters: {
    conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' }, combinator: 'and', conditions: [
      { leftValue: expr('{{ $json.is_lead }}'), operator: { type: 'boolean', operation: 'true', singleValue: true } },
      { leftValue: expr('{{ $json.score }}'), operator: { type: 'number', operation: 'gte' }, rightValue: expr("{{ $('Config').first().json.minScore }}") }
    ] }, options: {} } },
  output: [{ found_at: '2026-12-02 09:00', score: 85, is_lead: true, market: 'Global', language: 'en', source: 'reddit/r/forhire', title: '[Hiring] n8n expert', client_need: 'Automate CRM', suggested_offer: 'CRM automation', outreach_message: 'Hi...', url: 'https://reddit.com/x', author: 'u/x', posted_at: '2026-12-01', status: 'New', notes: '' }]
});
const saveLeads = node({
  type: 'n8n-nodes-base.googleSheets', version: 4.7,
  config: {
    name: "Save to Google Sheet (Leads)", position: [1760, 300],
    parameters: {
      resource: 'sheet', operation: 'append',
      documentId: { __rl: true, mode: 'list', value: '', cachedResultName: 'AI Automation CRM' },
      sheetName: { __rl: true, mode: 'name', value: "Leads" },
      columns: { mappingMode: 'autoMapInputData', value: {}, schema: [] },
      options: {}
    },
    credentials: { googleSheetsOAuth2Api: newCredential('Google Sheets') }
  },
  output: [{ ok: true }]
});
const hotLead = ifElse({
  version: 2.2,
  config: { name: 'Hot Lead?', position: [1980, 300], parameters: {
    conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' }, combinator: 'and', conditions: [
      { leftValue: expr("{{ $('Parse AI Result').item.json.score }}"), operator: { type: 'number', operation: 'gte' }, rightValue: expr("{{ $('Config').first().json.hotScore }}") }
    ] }, options: {} } }
});
const tgAlert = node({
  type: 'n8n-nodes-base.telegram', version: 1.2,
  config: {
    name: "Telegram Alert", position: [2200, 200], onError: 'continueRegularOutput',
    parameters: {
      resource: 'message', operation: 'sendMessage',
      chatId: 'YOUR_TELEGRAM_CHAT_ID',
      text: expr("\ud83d\udd25 Hot lead ({{ $('Parse AI Result').item.json.score }}/100) \u2014 {{ $('Parse AI Result').item.json.market }}\n\n<b>{{ $('Parse AI Result').item.json.title }}</b>\n\nNeed: {{ $('Parse AI Result').item.json.client_need }}\nPitch: {{ $('Parse AI Result').item.json.suggested_offer }}\n\nDraft message:\n{{ $('Parse AI Result').item.json.outreach_message }}\n\n{{ $('Parse AI Result').item.json.url }}"),
      additionalFields: { appendAttribution: false, disable_web_page_preview: true, parse_mode: 'HTML' }
    },
    credentials: { telegramApi: { id: 'D7MCixSBy6VPyWws', name: 'Ahmed_bot' } }
  },
  output: [{ ok: true }]
});
const note = sticky('## Setup\n1. Edit the **Config** node (services, portfolio link, Serper.dev key for LinkedIn/Mostaql/Khamsat/Gulf search).\n2. Pick your Google Sheet in **Save to Google Sheet** (tab `Leads`).\n3. Put your Telegram chat id in **Telegram Alert**.\n4. Publish. Dedupe only remembers posts in production runs.', [], { color: 4, position: [0, 0], width: 520, height: 220 });

export default workflow('ai-lead-finder', 'AI Automation — Lead Finder (Egypt / Gulf / Global)')
  .add(dailyTrigger)
  .to(config)
  .to(fetchLeads)
  .to(dedupe)
  .to(buildPrompt)
  .to(qualify)
  .to(parseAi)
  .to(goodLeads)
  .to(saveLeads)
  .to(hotLead.onTrue(tgAlert))
  .add(note)
  .group('Collect', [config, fetchLeads, dedupe], { description: 'Searches Reddit, Hacker News and Google (LinkedIn, Mostaql, Khamsat, Upwork, X) and drops posts already seen' })
  .group('Qualify with Claude', [buildPrompt, qualify, parseAi, goodLeads], { description: 'Claude scores each post, writes the need and a draft outreach message; keeps leads scoring at or above minScore' });
