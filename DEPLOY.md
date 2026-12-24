# ميزان — نشر على GitHub Pages

## الحالة

- المشروع على Supabase: `qnisitvzwaebmcqjjqfc` (منطقة أوروبا، خطة مجانية).
- السكيما + RLS + البيانات التجريبية جاهزة (راجع `schema.sql`).
- التطبيق ثابت (SPA) في `/workspace/mizan-pages`:
  - `index.html` (كل الـCSS والـJS مدمجين، 90KB)
  - `cairo-arabic.woff2`, `cairo-latin.woff2`, `cairo-latin-ext.woff2`
  - `favicon.svg`
- المصادر غير المدمجة في `/workspace/mizan-supabase`:
  `config.js`, `ui.js`, `manager.js`, `engineer.js`, `app.js`, `css/app.css`, `index.html`.

## إعادة بناء الملف الواحد

```bash
cd /workspace/mizan-supabase && python3 - <<'PY'
css = open('css/app.css').read()
for n in ['cairo-arabic','cairo-latin','cairo-latin-ext']:
    css = css.replace(f"url('/fonts/{n}.woff2')", f"url('./{n}.woff2')")
js = "\n".join(open(f).read() for f in ['config.js','ui.js','manager.js','engineer.js','app.js'])
html = open('index.html').read()
html = html.replace('<link rel="stylesheet" href="./css/app.css">', f'<style>\n{css}\n</style>')
html = html.replace('<script src="./config.js"></script>\n<script src="./ui.js"></script>\n<script src="./manager.js"></script>\n<script src="./engineer.js"></script>\n<script src="./app.js"></script>', f'<script>\n{js}\n</script>')
open('/workspace/mizan-pages/index.html','w').write(html)
PY
```

## النشر

الريبو موجود وفاضي: https://github.com/mohedjpio/mizan

المطلوب أول commit. أسرع طريق:

```bash
cd /workspace/mizan-pages
git init -b main
git add -A
git commit -m "ميزان: تطبيق حسابات المهندسين على Supabase"
git remote add origin https://<token>@github.com/mohedjpio/mizan.git
git push -u origin main
```

التوكن موجود في الـvault باسم «GitHub token (mohedjpio)» — لازم إذن المستخدم لاستخدامه.

بعد الـpush: Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)` → Save.
الرابط: https://mohedjpio.github.io/mizan/

## ناقص في التطبيق

1. Edge Function باسم `create-engineer` (تتحقق من JWT المدير، تنشئ المستخدم بمفتاح الخدمة، تضيف صف في profiles).
   الواجهة بتنادي `https://qnisitvzwaebmcqjjqfc.supabase.co/functions/v1/create-engineer` بالفعل.
2. manifest + أيقونات + theme-color للتثبيت على الموبايل (من غير تغيير الشكل).
3. شاشة تغيير كلمة المرور للمهندس (auth.updateUser).
