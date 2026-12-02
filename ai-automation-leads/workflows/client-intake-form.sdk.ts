import { workflow, node, trigger, sticky, ifElse, newCredential, expr } from '@n8n/workflow-sdk';

const requestForm = trigger({
  type: 'n8n-nodes-base.formTrigger', version: 2.6,
  config: { name: 'Client Request Form', position: [0, 300], parameters: {
    formTitle: "\u0637\u0644\u0628 \u062e\u062f\u0645\u0629 \u0623\u062a\u0645\u062a\u0629 \u0648\u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064a | AI Automation Request",
    formDescription: "\u0627\u0643\u062a\u0628 \u0644\u0646\u0627 \u0627\u062d\u062a\u064a\u0627\u062c\u0643 \u0648\u0647\u0646\u0631\u062f \u0639\u0644\u064a\u0643 \u062e\u0644\u0627\u0644 24 \u0633\u0627\u0639\u0629 \u0628\u0641\u0643\u0631\u0629 \u062d\u0644 + \u0627\u0644\u0628\u0648\u0631\u062a\u0641\u0648\u0644\u064a\u0648 + \u0639\u0631\u0636 \u0633\u0639\u0631 \u0645\u0628\u062f\u0626\u064a.\nTell us what you need \u2014 you'll get a solution idea, portfolio and an initial quote within 24 hours.",
    formFields: { values: [{"fieldName": "name", "fieldLabel": "الاسم / Full name", "fieldType": "text", "requiredField": true}, {"fieldName": "company", "fieldLabel": "اسم الشركة / Company", "fieldType": "text", "requiredField": false, "placeholder": "اختياري / optional"}, {"fieldName": "email", "fieldLabel": "الإيميل / Email", "fieldType": "email", "requiredField": true}, {"fieldName": "whatsapp", "fieldLabel": "واتساب / WhatsApp (with country code)", "fieldType": "text", "requiredField": false, "placeholder": "+20 / +966 / +971 ..."}, {"fieldName": "country", "fieldLabel": "الدولة / Country", "fieldType": "dropdown", "requiredField": true, "fieldOptions": {"values": [{"option": "Egypt"}, {"option": "Saudi Arabia"}, {"option": "UAE"}, {"option": "Kuwait"}, {"option": "Qatar"}, {"option": "Bahrain"}, {"option": "Oman"}, {"option": "Other"}]}}, {"fieldName": "industry", "fieldLabel": "المجال / Industry", "fieldType": "dropdown", "requiredField": true, "fieldOptions": {"values": [{"option": "E-commerce"}, {"option": "Real estate"}, {"option": "Healthcare / Clinics"}, {"option": "Education"}, {"option": "Marketing agency"}, {"option": "Restaurants / F&B"}, {"option": "Logistics"}, {"option": "Finance / Accounting"}, {"option": "SaaS / Tech"}, {"option": "Other"}]}}, {"fieldName": "services", "fieldLabel": "إيه الخدمة اللي محتاجها؟ / What do you need?", "fieldType": "checkbox", "requiredField": true, "fieldOptions": {"values": [{"option": "Workflow automation (n8n / Make / Zapier)"}, {"option": "AI chatbot / AI agent (WhatsApp, Web, Telegram)"}, {"option": "CRM & sales automation"}, {"option": "Document / data processing with AI"}, {"option": "Reports & dashboards automation"}, {"option": "Full digital transformation plan"}, {"option": "Not sure — need consultation"}]}}, {"fieldName": "tools", "fieldLabel": "الأدوات اللي بتستخدمها حاليًا / Tools you use today", "fieldType": "checkbox", "requiredField": false, "fieldOptions": {"values": [{"option": "Google Workspace"}, {"option": "Microsoft 365"}, {"option": "Excel / Sheets"}, {"option": "WhatsApp Business"}, {"option": "HubSpot"}, {"option": "Zoho"}, {"option": "Salesforce"}, {"option": "Odoo"}, {"option": "Shopify / Salla / Zid"}, {"option": "Notion"}, {"option": "Slack"}, {"option": "Other"}]}}, {"fieldName": "problem", "fieldLabel": "اشرح المشكلة أو العملية اللي عايز تأتمتها / Describe the process to automate", "fieldType": "textarea", "requiredField": true, "placeholder": "مثال: بنرد على 200 رسالة واتساب يوميًا يدويًا وبننقل الطلبات لشيت..."}, {"fieldName": "hours_per_week", "fieldLabel": "كام ساعة في الأسبوع بتضيع في الشغل ده؟ / Hours per week spent on it", "fieldType": "number", "requiredField": false}, {"fieldName": "budget", "fieldLabel": "الميزانية / Budget (USD)", "fieldType": "dropdown", "requiredField": true, "fieldOptions": {"values": [{"option": "< $300"}, {"option": "$300 – $1,000"}, {"option": "$1,000 – $3,000"}, {"option": "$3,000 – $10,000"}, {"option": "$10,000+"}, {"option": "Monthly retainer"}, {"option": "Not sure yet"}]}}, {"fieldName": "timeline", "fieldLabel": "الوقت المطلوب / Timeline", "fieldType": "dropdown", "requiredField": true, "fieldOptions": {"values": [{"option": "ASAP (this week)"}, {"option": "Within 2 weeks"}, {"option": "Within a month"}, {"option": "Just exploring"}]}}, {"fieldName": "wants", "fieldLabel": "تحب نبعتلك إيه؟ / What would you like from us?", "fieldType": "checkbox", "requiredField": true, "fieldOptions": {"values": [{"option": "Portfolio & case studies"}, {"option": "Free 30-min consultation call"}, {"option": "Proposal with price & timeline"}, {"option": "Demo of a similar solution"}]}}, {"fieldName": "attachments", "fieldLabel": "ملفات أو أمثلة / Attach files (optional)", "fieldType": "file", "requiredField": false, "multipleFiles": true}, {"fieldName": "source", "fieldLabel": "عرفتنا منين؟ / How did you hear about us?", "fieldType": "dropdown", "requiredField": false, "fieldOptions": {"values": [{"option": "LinkedIn"}, {"option": "Facebook"}, {"option": "Instagram"}, {"option": "WhatsApp"}, {"option": "Referral"}, {"option": "Mostaql / Khamsat"}, {"option": "Upwork"}, {"option": "Google"}, {"option": "Other"}]}}] },
    responseMode: 'onReceived',
    options: { appendAttribution: false, path: 'ai-automation-request', buttonLabel: 'إرسال / Submit',
      respondWithOptions: { values: { respondWith: 'text', formSubmittedText: "\u0634\u0643\u0631\u064b\u0627! \u0627\u0633\u062a\u0644\u0645\u0646\u0627 \u0637\u0644\u0628\u0643 \u0648\u0647\u0646\u062a\u0648\u0627\u0635\u0644 \u0645\u0639\u0627\u0643 \u062e\u0644\u0627\u0644 24 \u0633\u0627\u0639\u0629 \u2705 | Thanks! We'll get back to you within 24 hours." } } }
  } },
  output: [{ name: 'Sara', email: 'sara@example.com', country: 'UAE', services: ['AI chatbot / AI agent (WhatsApp, Web, Telegram)'], problem: 'We answer 200 WhatsApp messages a day manually', budget: '$1,000 – $3,000', submittedAt: '2026-12-02T10:00:00' }]
});
const prepare = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: "Prepare Request", position: [220, 300], parameters: { jsCode: "const v = $json;\nconst j = (x) => Array.isArray(x) ? x.join(', ') : (x ?? '');\nconst req = {\n  name: j(v.name), company: j(v.company), email: j(v.email), whatsapp: j(v.whatsapp),\n  country: j(v.country), industry: j(v.industry), services: j(v.services), tools: j(v.tools),\n  problem: j(v.problem), hours_per_week: j(v.hours_per_week), budget: j(v.budget),\n  timeline: j(v.timeline), wants: j(v.wants), source: j(v.source),\n  submitted_at: v.submittedAt || new Date().toISOString(),\n};\n\nconst system = `You are the assistant of a freelance AI-automation consultant. Analyse a client intake request.\nReturn ONLY JSON, no markdown:\n{\"summary\": \"2 sentences\",\n \"proposed_solution\": \"concrete solution: which tools (n8n, AI model, WhatsApp API, CRM...) and the main workflow steps\",\n \"complexity\": \"Low\" | \"Medium\" | \"High\",\n \"estimated_hours\": number,\n \"suggested_price_usd\": \"range, consistent with the client's budget and market\",\n \"priority\": \"Hot\" | \"Warm\" | \"Cold\",\n \"questions_to_ask\": [\"up to 4 discovery questions\"],\n \"client_email_reply\": \"warm reply in the client's language (Arabic if from Egypt/Gulf and wrote in Arabic, else English): thank them, restate their need in one line, give one quick-win idea, propose a call. Max 120 words.\"}`;\nreturn [{ json: { ...req, requestBody: { systemInstruction: { parts: [{ text: system }] },\n  contents: [{ role: 'user', parts: [{ text: JSON.stringify(req, null, 2) }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 2048, temperature: 0.4 } } } }];" } },
  output: [{ name: 'Sara', email: 'sara@example.com', requestBody: {} }]
});
const analyse = node({
  type: 'n8n-nodes-base.httpRequest', version: 4.5,
  config: {
    name: "Claude: Analyse Request", position: [440, 300], retryOnFail: true, maxTries: 3, waitBetweenTries: 3000,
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
const parseAnalysis = node({
  type: 'n8n-nodes-base.code', version: 2,
  config: { name: "Parse Analysis", position: [660, 300], parameters: { jsCode: "const req = $('Prepare Request').first().json;\nconst txt = ($json.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');\nlet ai = {};\ntry { ai = JSON.parse(txt.match(/\\{[\\s\\S]*\\}/)[0]); } catch (e) { ai = { summary: 'AI parse error', priority: 'Warm' }; }\nconst { requestBody, ...client } = req;\nreturn [{ json: { ...client,\n  ai_summary: ai.summary || '', proposed_solution: ai.proposed_solution || '',\n  complexity: ai.complexity || '', estimated_hours: ai.estimated_hours || '',\n  suggested_price_usd: ai.suggested_price_usd || '', priority: ai.priority || 'Warm',\n  questions_to_ask: (ai.questions_to_ask || []).join(' | '),\n  client_email_reply: ai.client_email_reply || '', status: 'New' } }];" } },
  output: [{ name: 'Sara', company: 'Clinic X', email: 'sara@example.com', whatsapp: '+971500000000', country: 'UAE', budget: '$1,000 – $3,000', timeline: 'Within 2 weeks', wants: 'Portfolio & case studies', priority: 'Hot', ai_summary: 'Wants WhatsApp booking bot', proposed_solution: 'n8n + WhatsApp API', suggested_price_usd: '1500-2500', client_email_reply: 'Hi Sara...' }]
});
const saveRequest = node({
  type: 'n8n-nodes-base.googleSheets', version: 4.7,
  config: {
    name: "Save to Google Sheet (Requests)", position: [880, 300],
    parameters: {
      resource: 'sheet', operation: 'append',
      documentId: { __rl: true, mode: 'list', value: '', cachedResultName: 'AI Automation CRM' },
      sheetName: { __rl: true, mode: 'name', value: "Requests" },
      columns: { mappingMode: 'autoMapInputData', value: {}, schema: [] },
      options: {}
    },
    credentials: { googleSheetsOAuth2Api: newCredential('Google Sheets') }
  },
  output: [{ ok: true }]
});
const tgRequest = node({
  type: 'n8n-nodes-base.telegram', version: 1.2,
  config: {
    name: "Telegram: New Request", position: [1100, 200], onError: 'continueRegularOutput',
    parameters: {
      resource: 'message', operation: 'sendMessage',
      chatId: 'YOUR_TELEGRAM_CHAT_ID',
      text: expr("\ud83d\udce5 New client request \u2014 {{ $('Parse Analysis').item.json.priority }}\n<b>{{ $('Parse Analysis').item.json.name }}</b> ({{ $('Parse Analysis').item.json.company }}) \u2014 {{ $('Parse Analysis').item.json.country }}\nBudget: {{ $('Parse Analysis').item.json.budget }} | Timeline: {{ $('Parse Analysis').item.json.timeline }}\nWants: {{ $('Parse Analysis').item.json.wants }}\n\n{{ $('Parse Analysis').item.json.ai_summary }}\n\nSolution: {{ $('Parse Analysis').item.json.proposed_solution }}\nPrice idea: {{ $('Parse Analysis').item.json.suggested_price_usd }}\n\ud83d\udce7 {{ $('Parse Analysis').item.json.email }}  \ud83d\udcf1 {{ $('Parse Analysis').item.json.whatsapp }}"),
      additionalFields: { appendAttribution: false, disable_web_page_preview: true, parse_mode: 'HTML' }
    },
    credentials: { telegramApi: { id: 'D7MCixSBy6VPyWws', name: 'Ahmed_bot' } }
  },
  output: [{ ok: true }]
});
const emailClient = node({
  type: 'n8n-nodes-base.gmail', version: 2.2,
  config: { name: 'Email Client (auto-reply)', position: [1100, 400], onError: 'continueRegularOutput', parameters: {
    resource: 'message', operation: 'send',
    sendTo: expr("{{ $('Parse Analysis').item.json.email }}"),
    subject: expr("Re: Your automation request — {{ $('Parse Analysis').item.json.company || $('Parse Analysis').item.json.name }}"),
    emailType: 'text',
    message: expr("{{ $('Parse Analysis').item.json.client_email_reply }}\n\nPortfolio & case studies: https://YOUR-PORTFOLIO-LINK\nBook a call: https://YOUR-CALENDLY-LINK\n\n\u2014 Ahmed"),
    options: { appendAttribution: false }
  }, credentials: { gmailOAuth2: { id: 'gXlL7mw1K0PAJdQN', name: 'Gmail account' } } },
  output: [{ id: 'msg1' }]
});

const note = sticky('## Setup\n1. Pick your Google Sheet in **Save to Google Sheet** (tab `Requests`).\n2. Put your Telegram chat id in **Telegram: New Request**.\n3. Replace the portfolio / Calendly links in **Email Client**.\n4. Publish, then share the form URL (path `ai-automation-request`).', [], { color: 4, position: [0, 0], width: 520, height: 220 });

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
  .group('Analyse with Claude', [prepare, analyse, parseAnalysis], { description: 'Claude summarises the request, proposes a solution, price range and discovery questions, and drafts the client reply' });
