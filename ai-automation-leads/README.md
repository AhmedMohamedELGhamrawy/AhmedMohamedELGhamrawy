# AI Automation — نظام جلب العملاء (مصر / الخليج / العالم)

فيه هنا ورك فلوين n8n جاهزين للـ import:

| الملف | بيعمل إيه |
|---|---|
| `workflows/lead-finder.json` | كل يوم الساعة 9 الصبح يدور على ناس بتطلب أتمتة / AI في Reddit و Hacker News، وكمان (لو حطيت مفتاح Serper) في بوستات LinkedIn ومستقل وخمسات و Upwork و X. بعدين Claude يقيّم كل بوست (هل ده عميل فعلًا؟ درجة من 100، السوق، الاحتياج) ويكتبلك رسالة تواصل بنفس لغته ولهجته، ويحفظ الكويس في Google Sheet ويبعتلك على تيليجرام أي ليد سخن (80+). |
| `workflows/client-intake-form.json` | فورم عربي/إنجليزي على n8n بتبعت لينكه لأي حد مهتم (الاسم، الدولة، المجال، الخدمة المطلوبة، الأدوات، المشكلة، الميزانية، الوقت، وعايز بورتفوليو ولا مكالمة ولا عرض سعر، ورفع ملفات). أول ما يتبعت: Claude يحلل الطلب ويقترح حل وسعر وأسئلة للمكالمة، يتحفظ في الشيت، يوصلك تيليجرام، والعميل يوصله إيميل رد تلقائي فيه لينك البورتفوليو والحجز. |
| `workflows/build.py` | السورس اللي بيولّد الـ JSON. لو عدّلت الكود هنا شغّل `python3 build.py`. |

## التشغيل (حوالي 15 دقيقة)

1. **Import**: في n8n ← Workflows ← Import from File ← اختار الملفين.
2. **Credentials**:
   - **Claude** (نود `Claude: ...`): اعمل credential من نوع *Header Auth*، الاسم `x-api-key` والقيمة مفتاح Anthropic API.
   - **Google Sheets** و **Gmail** و **Telegram**: الـ credentials العادية بتاعة n8n.
3. **Google Sheet**: اعمل شيت فيه تابين:
   - `Leads` وأول صف فيه: `found_at, score, is_lead, market, language, source, title, client_need, suggested_offer, outreach_message, url, author, posted_at, status, notes`
   - `Requests` وأول صف فيه: `name, company, email, whatsapp, country, industry, services, tools, problem, hours_per_week, budget, timeline, wants, source, submitted_at, ai_summary, proposed_solution, complexity, estimated_hours, suggested_price_usd, priority, questions_to_ask, client_email_reply, status`
   - حط لينك الشيت في نودز `Save to Google Sheet`.
4. **نود `Config`** في ورك فلو جلب العملاء: حط خدماتك، ولينك البورتفوليو، ولينك الفورم، و`serperApiKey` (من serper.dev، فيه 2,500 بحث مجانًا، وهو اللي بيجيب LinkedIn ومستقل وخمسات والخليج). عدّل الكلمات زي ما تحب.
5. **Telegram chat id**: ابعت رسالة للبوت بتاعك وهات الـ chat id، وحطه في نودز التيليجرام.
6. **Activate** للاتنين. لينك الفورم هيبقى: `https://<n8n-domain>/form/ai-automation-request`

> ملاحظات:
> - منع التكرار بيشتغل بس والورك فلو **Active** (التشغيل اليدوي للتجربة مش بيحفظ اللي شافه).
> - Reddit ساعات بيرجّع 403 لسيرفرات الداتا سنتر. لو حصل ده، الأخطاء بتظهر في الـ log والباقي بيكمل عادي.
> - التكلفة: مع `claude-haiku-5-5` و60 ليد في اليوم، تكلفة Claude قليلة جدًا.
> - **ماتبعتش رسائل أوتوماتيك للناس.** الورك فلو بيكتب مسودة الرسالة، وإنت بتراجعها وتبعتها بنفسك. ده بيحمي حساباتك من الحظر، وبيجيب ردود أحسن بكتير.

## روتين يومي (30–45 دقيقة)
1. افتح الشيت ← رتّب على `score` ← خد أحسن 10.
2. عدّل مسودة الرسالة شوية وابعتها (DM / تعليق / proposal) وغيّر `status` لـ `Contacted`.
3. أي حد يرد: ابعتله لينك الفورم ← هيوصلك تحليل الطلب وعرض السعر المقترح جاهز.
4. بعد يومين أو 3 ابعت follow-up واحد بس لكل حد مردّش.

## قوالب رسائل التواصل

**مصر (عامية):**
> أهلًا [الاسم]، شفت بوستك عن [المشكلة]. أنا بعمل أتمتة بالـ AI و n8n، وعملت قبل كده حاجة شبهها لـ[مجال] وفّرت حوالي [X] ساعة في الأسبوع. عندي فكرة سريعة: [فكرة واحدة]. لو تحب أبعتلك مثال من شغلي، أو نتكلم 15 دقيقة؟

**الخليج:**
> مرحبًا [الاسم]، اطلعت على طلبكم بخصوص [المشكلة]. أشتغل على أتمتة العمليات بالذكاء الاصطناعي (واتساب، CRM، تقارير). ممكن نختصر عليكم [النتيجة] عن طريق [فكرة]. يسعدني أرسل لكم نماذج من أعمال سابقة وعرض مبدئي. يناسبكم؟

**Global:**
> Hi [Name], saw your post about [problem]. I build AI automations with n8n. I recently did something similar for a [industry] team and it saved them about [X] hrs/week. Quick idea for you: [idea]. Want me to send a 2-min Loom showing how it would work?
