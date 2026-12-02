"""Generates n8n Workflow SDK code (for the n8n MCP create_workflow_from_code tool)
from the same JS used in build.py. Outputs lead-finder.sdk.ts and client-intake-form.sdk.ts."""
import json, os, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("b", os.path.join(HERE, "build.py"))
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)

s = json.dumps  # JS-safe string literal
ANTHROPIC = "{ id: 'RW3lYgWRSOQsYle5', name: 'Gear Z' }"
TELEGRAM = "{ id: 'D7MCixSBy6VPyWws', name: 'Ahmed_bot' }"
GMAIL = "{ id: 'gXlL7mw1K0PAJdQN', name: 'Gmail account' }"
IMPORT = "import { workflow, node, trigger, sticky, ifElse, newCredential, expr } from '@n8n/workflow-sdk';\n\n"


def code_node(var, name, js, out, pos):
    return f"""const {var} = node({{
  type: 'n8n-nodes-base.code', version: 2,
  config: {{ name: {s(name)}, position: {pos}, parameters: {{ jsCode: {s(js.strip())} }} }},
  output: [{out}]
}});
"""


def claude(var, name, pos):
    return f"""const {var} = node({{
  type: 'n8n-nodes-base.httpRequest', version: 4.5,
  config: {{
    name: {s(name)}, position: {pos}, retryOnFail: true, maxTries: 3, waitBetweenTries: 3000,
    parameters: {{
      method: 'POST', url: 'https://api.anthropic.com/v1/messages',
      authentication: 'predefinedCredentialType', nodeCredentialType: 'anthropicApi',
      sendHeaders: true,
      headerParameters: {{ parameters: [{{ name: 'anthropic-version', value: '2023-06-01' }}] }},
      sendBody: true, contentType: 'json', specifyBody: 'json',
      jsonBody: expr('{{{{ JSON.stringify($json.requestBody) }}}}'),
      options: {{ batching: {{ batch: {{ batchSize: 5, batchInterval: 1500 }} }}, timeout: 60000 }}
    }},
    credentials: {{ anthropicApi: {ANTHROPIC} }}
  }},
  output: [{{ content: [{{ type: 'text', text: '{{"is_lead": true}}' }}] }}]
}});
"""


def sheets(var, name, tab, pos):
    return f"""const {var} = node({{
  type: 'n8n-nodes-base.googleSheets', version: 4.7,
  config: {{
    name: {s(name)}, position: {pos},
    parameters: {{
      resource: 'sheet', operation: 'append',
      documentId: {{ __rl: true, mode: 'list', value: '', cachedResultName: 'AI Automation CRM' }},
      sheetName: {{ __rl: true, mode: 'name', value: {s(tab)} }},
      columns: {{ mappingMode: 'autoMapInputData', value: {{}}, schema: [] }},
      options: {{}}
    }},
    credentials: {{ googleSheetsOAuth2Api: newCredential('Google Sheets') }}
  }},
  output: [{{ ok: true }}]
}});
"""


def tg(var, name, text, pos):
    return f"""const {var} = node({{
  type: 'n8n-nodes-base.telegram', version: 1.2,
  config: {{
    name: {s(name)}, position: {pos}, onError: 'continueRegularOutput',
    parameters: {{
      resource: 'message', operation: 'sendMessage',
      chatId: 'YOUR_TELEGRAM_CHAT_ID',
      text: expr({s(text)}),
      additionalFields: {{ appendAttribution: false, disable_web_page_preview: true, parse_mode: 'HTML' }}
    }},
    credentials: {{ telegramApi: {TELEGRAM} }}
  }},
  output: [{{ ok: true }}]
}});
"""


def cond(left, op_type, op, right):
    return (f"{{ options: {{ caseSensitive: true, leftValue: '', typeValidation: 'loose' }}, combinator: 'and', "
            f"conditions: [{{ leftValue: expr({s(left)}), operator: {{ type: '{op_type}', operation: '{op}'"
            + (", singleValue: true }" if right is None else f" }}, rightValue: {right}") + " }] }")


# ------------------------------------------------------------- Lead finder
LEAD_SAMPLE = "{ source: 'reddit/r/forhire', market: 'Global', title: '[Hiring] n8n expert', text: 'Need automation', url: 'https://reddit.com/x', author: 'u/x', created: '2026-12-01' }"
PARSED_SAMPLE = "{ found_at: '2026-12-02 09:00', score: 85, is_lead: true, market: 'Global', language: 'en', source: 'reddit/r/forhire', title: '[Hiring] n8n expert', client_need: 'Automate CRM', suggested_offer: 'CRM automation', outreach_message: 'Hi...', url: 'https://reddit.com/x', author: 'u/x', posted_at: '2026-12-01', status: 'New', notes: '' }"

lead = IMPORT + f"""const dailyTrigger = trigger({{
  type: 'n8n-nodes-base.scheduleTrigger', version: 1.2,
  config: {{ name: 'Every day 9 AM', position: [0, 300], parameters: {{ rule: {{ interval: [{{ triggerAtHour: 9 }}] }} }} }},
  output: [{{}}]
}});
"""
lead += code_node("config", "Config", b.CONFIG_JS, "{ myServices: 'AI automation', minScore: 60, hotScore: 80 }", "[220, 300]")
lead += code_node("fetchLeads", "Fetch Leads (Reddit, HN, Google/LinkedIn)", b.FETCH_JS, "{ leads: [], errors: [] }", "[440, 300]")
lead += code_node("dedupe", "Dedupe + New Only", b.DEDUPE_JS, LEAD_SAMPLE, "[660, 300]")
lead += code_node("buildPrompt", "Build AI Prompt", b.BUILD_PROMPT_JS, LEAD_SAMPLE, "[880, 300]")
lead += claude("qualify", "Claude: Qualify Lead", "[1100, 300]")
lead += code_node("parseAi", "Parse AI Result", b.PARSE_JS, PARSED_SAMPLE, "[1320, 300]")
lead += f"""const goodLeads = node({{
  type: 'n8n-nodes-base.filter', version: 2.2,
  config: {{ name: 'Good Leads Only', position: [1540, 300], parameters: {{
    conditions: {{ options: {{ caseSensitive: true, leftValue: '', typeValidation: 'loose' }}, combinator: 'and', conditions: [
      {{ leftValue: expr('{{{{ $json.is_lead }}}}'), operator: {{ type: 'boolean', operation: 'true', singleValue: true }} }},
      {{ leftValue: expr('{{{{ $json.score }}}}'), operator: {{ type: 'number', operation: 'gte' }}, rightValue: expr("{{{{ $('Config').first().json.minScore }}}}") }}
    ] }}, options: {{}} }} }},
  output: [{PARSED_SAMPLE}]
}});
"""
lead += sheets("saveLeads", "Save to Google Sheet (Leads)", "Leads", "[1760, 300]")
lead += f"""const hotLead = ifElse({{
  version: 2.2,
  config: {{ name: 'Hot Lead?', position: [1980, 300], parameters: {{
    conditions: {{ options: {{ caseSensitive: true, leftValue: '', typeValidation: 'loose' }}, combinator: 'and', conditions: [
      {{ leftValue: expr("{{{{ $('Parse AI Result').item.json.score }}}}"), operator: {{ type: 'number', operation: 'gte' }}, rightValue: expr("{{{{ $('Config').first().json.hotScore }}}}") }}
    ] }}, options: {{}} }} }}
}});
"""
LEAD_TG = ("🔥 Hot lead ({{ $('Parse AI Result').item.json.score }}/100) — {{ $('Parse AI Result').item.json.market }}\n\n"
           "<b>{{ $('Parse AI Result').item.json.title }}</b>\n\n"
           "Need: {{ $('Parse AI Result').item.json.client_need }}\n"
           "Pitch: {{ $('Parse AI Result').item.json.suggested_offer }}\n\n"
           "Draft message:\n{{ $('Parse AI Result').item.json.outreach_message }}\n\n"
           "{{ $('Parse AI Result').item.json.url }}")
lead += tg("tgAlert", "Telegram Alert", LEAD_TG, "[2200, 200]")
lead += """const note = sticky('## Setup\\n1. Edit the **Config** node (services, portfolio link, Serper.dev key for LinkedIn/Mostaql/Khamsat/Gulf search).\\n2. Pick your Google Sheet in **Save to Google Sheet** (tab `Leads`).\\n3. Put your Telegram chat id in **Telegram Alert**.\\n4. Publish. Dedupe only remembers posts in production runs.', [], { color: 4, position: [0, 0], width: 520, height: 220 });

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
"""

# ------------------------------------------------------------- Intake form
def fld(name, label, type_="text", req=False, ph="", opts=None):
    d = {"fieldName": name, "fieldLabel": label, "fieldType": type_, "requiredField": req}
    if ph:
        d["placeholder"] = ph
    if opts:
        d["fieldOptions"] = {"values": [{"option": o} for o in opts]}
    return d

src = {f["fieldLabel"]: f for f in b.FIELDS}
names = ["name", "company", "email", "whatsapp", "country", "industry", "services", "tools", "problem",
         "hours_per_week", "budget", "timeline", "wants", "attachments", "source"]
FIELDS = []
for n, f in zip(names, b.FIELDS):
    t = f["fieldType"]
    if f.get("multiselect"):
        t = "checkbox"
    opts = [o["option"] for o in f["fieldOptions"]["values"]] if "fieldOptions" in f else None
    d = fld(n, f["fieldLabel"], t, f["requiredField"], f.get("placeholder", ""), opts)
    if t == "file":
        d["multipleFiles"] = True
    FIELDS.append(d)

PREP_JS = r"""
const v = $json;
const j = (x) => Array.isArray(x) ? x.join(', ') : (x ?? '');
const req = {
  name: j(v.name), company: j(v.company), email: j(v.email), whatsapp: j(v.whatsapp),
  country: j(v.country), industry: j(v.industry), services: j(v.services), tools: j(v.tools),
  problem: j(v.problem), hours_per_week: j(v.hours_per_week), budget: j(v.budget),
  timeline: j(v.timeline), wants: j(v.wants), source: j(v.source),
  submitted_at: v.submittedAt || new Date().toISOString(),
};
""" + b.INTAKE_PREP_JS.split("submitted_at: v.submittedAt || new Date().toISOString(),\n};", 1)[1]

REQ_SAMPLE = "{ name: 'Sara', company: 'Clinic X', email: 'sara@example.com', whatsapp: '+971500000000', country: 'UAE', budget: '$1,000 – $3,000', timeline: 'Within 2 weeks', wants: 'Portfolio & case studies', priority: 'Hot', ai_summary: 'Wants WhatsApp booking bot', proposed_solution: 'n8n + WhatsApp API', suggested_price_usd: '1500-2500', client_email_reply: 'Hi Sara...' }"

intake = IMPORT + f"""const requestForm = trigger({{
  type: 'n8n-nodes-base.formTrigger', version: 2.6,
  config: {{ name: 'Client Request Form', position: [0, 300], parameters: {{
    formTitle: {s(b.intake_nodes[0]['parameters']['formTitle'])},
    formDescription: {s(b.intake_nodes[0]['parameters']['formDescription'])},
    formFields: {{ values: {json.dumps(FIELDS, ensure_ascii=False)} }},
    responseMode: 'onReceived',
    options: {{ appendAttribution: false, path: 'ai-automation-request', buttonLabel: 'إرسال / Submit',
      respondWithOptions: {{ values: {{ respondWith: 'text', formSubmittedText: {s(b.intake_nodes[0]['parameters']['options']['respondWithOptions']['values']['formSubmittedText'])} }} }} }}
  }} }},
  output: [{{ name: 'Sara', email: 'sara@example.com', country: 'UAE', services: ['AI chatbot / AI agent (WhatsApp, Web, Telegram)'], problem: 'We answer 200 WhatsApp messages a day manually', budget: '$1,000 – $3,000', submittedAt: '2026-12-02T10:00:00' }}]
}});
"""
intake += code_node("prepare", "Prepare Request", PREP_JS, "{ name: 'Sara', email: 'sara@example.com', requestBody: {} }", "[220, 300]")
intake += claude("analyse", "Claude: Analyse Request", "[440, 300]")
intake += code_node("parseAnalysis", "Parse Analysis", b.INTAKE_PARSE_JS, REQ_SAMPLE, "[660, 300]")
intake += sheets("saveRequest", "Save to Google Sheet (Requests)", "Requests", "[880, 300]")
REQ_TG = ("📥 New client request — {{ $('Parse Analysis').item.json.priority }}\n"
          "<b>{{ $('Parse Analysis').item.json.name }}</b> ({{ $('Parse Analysis').item.json.company }}) — {{ $('Parse Analysis').item.json.country }}\n"
          "Budget: {{ $('Parse Analysis').item.json.budget }} | Timeline: {{ $('Parse Analysis').item.json.timeline }}\n"
          "Wants: {{ $('Parse Analysis').item.json.wants }}\n\n"
          "{{ $('Parse Analysis').item.json.ai_summary }}\n\n"
          "Solution: {{ $('Parse Analysis').item.json.proposed_solution }}\n"
          "Price idea: {{ $('Parse Analysis').item.json.suggested_price_usd }}\n"
          "📧 {{ $('Parse Analysis').item.json.email }}  📱 {{ $('Parse Analysis').item.json.whatsapp }}")
intake += tg("tgRequest", "Telegram: New Request", REQ_TG, "[1100, 200]")
EMAIL_MSG = ("{{ $('Parse Analysis').item.json.client_email_reply }}\n\n"
             "Portfolio & case studies: https://YOUR-PORTFOLIO-LINK\n"
             "Book a call: https://YOUR-CALENDLY-LINK\n\n— Ahmed")
intake += f"""const emailClient = node({{
  type: 'n8n-nodes-base.gmail', version: 2.2,
  config: {{ name: 'Email Client (auto-reply)', position: [1100, 400], onError: 'continueRegularOutput', parameters: {{
    resource: 'message', operation: 'send',
    sendTo: expr("{{{{ $('Parse Analysis').item.json.email }}}}"),
    subject: expr("Re: Your automation request — {{{{ $('Parse Analysis').item.json.company || $('Parse Analysis').item.json.name }}}}"),
    emailType: 'text',
    message: expr({s(EMAIL_MSG)}),
    options: {{ appendAttribution: false }}
  }}, credentials: {{ gmailOAuth2: {GMAIL} }} }},
  output: [{{ id: 'msg1' }}]
}});

const note = sticky('## Setup\\n1. Pick your Google Sheet in **Save to Google Sheet** (tab `Requests`).\\n2. Put your Telegram chat id in **Telegram: New Request**.\\n3. Replace the portfolio / Calendly links in **Email Client**.\\n4. Publish, then share the form URL (path `ai-automation-request`).', [], {{ color: 4, position: [0, 0], width: 520, height: 220 }});

export default workflow('ai-client-intake', 'AI Automation — Client Intake Form')
  .add(requestForm)
  .to(prepare)
  .to(analyse)
  .to(parseAnalysis)
  .to(saveRequest)
  .to(tgRequest)
  .add(saveRequest)
  .to(emailClient)
  .add(note)
  .group('Analyse with Claude', [prepare, analyse, parseAnalysis], {{ description: 'Claude summarises the request, proposes a solution, price range and discovery questions, and drafts the client reply' }});
"""

for fn, code in [("lead-finder.sdk.ts", lead), ("client-intake-form.sdk.ts", intake)]:
    with open(os.path.join(HERE, fn), "w", encoding="utf-8") as fh:
        fh.write(code)
    print(fn, len(code))
