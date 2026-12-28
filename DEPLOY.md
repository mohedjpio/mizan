# ميزان — النشر

## الحالة الحالية

- التطبيق شغّال على Cloudflare Pages: **https://mizan-f1z.pages.dev** (مشروع `mizan`، رفع مباشر direct upload — مفيش ربط بـ GitHub).
- قاعدة البيانات على Supabase: `qnisitvzwaebmcqjjqfc`.
- جيت هَب (الريبو ده) بيحتفظ بالكود: `src/` هي المصادر، و`index.html` في الجذر هو الملف المبني اللي الموقع بيقدّمه فعلًا.
- الموقع القديم على GitHub Pages (`mohedjpio.github.io/mizan`) متوقف (404) — النشر بقى على Cloudflare Pages بس.

## الملفات

- `index.html` (الجذر) — الموقع المبني: كل الـCSS والـJS مدمجين في ملف واحد. ده اللي بيتبعت لـ Cloudflare Pages زي ما هو.
- `src/` — المصادر غير المدمجة:
  - `index.html` (القالب اللي بيتبني منه الملف النهائي)، `css/app.css`
  - `config.js`, `ui.js`, `i18n.js`, `media.js`, `filters.js`, `export.js`, `push.js`, `notify.js`,
    `manager.js`, `admin.js`, `archive.js`, `backup.js`, `comments.js`, `engineer.js`, `labor.js`, `projects.js`, `app.js`
  - `build.py`, `sw.js`, `supabase.js`, `manifest.webmanifest`, `_headers`
  - الخطوط والأيقونات
  - `schema.sql` و `sql*.sql` (ترتيب تشغيلهم من الأقدم للأحدث)، و`supabase/functions/` (الدوال على الحافة)

## إعادة بناء الملف الواحد

```bash
python3 build.py        # يقرأ من src/ ويكتب dist/index.html
```

الملف الناتج لازم يطلع **مطابق بايت ببايت** للي الموقع بيقدّمه. للتأكد:

```bash
curl -s https://mizan-f1z.pages.dev/ | md5sum
md5sum dist/index.html
```

## النشر على Cloudflare Pages

```bash
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... \
  npx -y wrangler@latest pages deploy dist --project-name mizan --branch main --commit-dirty=true
```

- التوكن لازم يكون من نوع Pages:Edit، وبيتحفظ في الڤولت مش في الريبو.
- بعد النشر، الاسم المستعار `mizan-f1z.pages.dev` ممكن ياخد دقيقة أو دقيقتين قبل ما يقدّم البناء الجديد — اتأكد من علامة (marker) في الملف اللي بيتقدّم نفسه، مش من رسالة النشر.
- الـservice worker بيخزّن الحزمة: امسحه (unregister + clear caches) وافتح بـ `?v=<عشوائي>` قبل أي مراجعة بصرية.

## الدوال على الحافة (Edge Functions)

بتتنشر من لوحة Supabase (Edge Functions ← الدالة ← Code ← Deploy) أو بـ Supabase CLI.
منها: `login-lookup` (فيه حد لمحاولات الدخول: 8 لكل اسم مستخدم و30 لكل IP في 5 دقايق)،
`create-manager`, `create-engineer`, `admin-account`, `push-send`.

## ملاحظات

- الأسرار (service role key، توكن Cloudflare) مش في الريبو. المفاتيح اللي التطبيق بيستخدمها في المتصفح هي المفتاح العام بس.
- أي تعديل على المخطط بيتعمل في محرر SQL على Supabase، وبيتسجل في `sql*.sql` هنا عشان يبقى فيه أثر.
