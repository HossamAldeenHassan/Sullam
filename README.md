# سُلَّم — Sullam

منصة تعليمية عربية تفاعلية تعمل دون إنترنت: دروس بخطوات، اختبارات متنوعة، إتقان، مراجعة متباعدة ومختلطة، امتحان محاكي، تقرير ولي أمر، شهادة إنجاز، ولوحة معلم لاستيراد المحتوى.

## هيكل المشروع

```
sullam/
├── www/                  واجهة التطبيق (تُنشر على GitHub Pages أو تُغلَّف APK)
│   ├── index.html        هيكل الصفحة
│   ├── css/app.css       كل التنسيقات
│   ├── js/data.js        المحتوى الافتراضي (مواد ودروس وأسئلة)
│   ├── js/app.js         منطق التطبيق كله
│   ├── sw.js             Service Worker للعمل دون إنترنت
│   ├── manifest.webmanifest
│   └── assets/icon.svg
├── tests/test.mjs        31 اختبارًا آليًا
├── docs/STRUCTURE.md     شرح الهيكل
├── capacitor.config.json إعداد تغليف أندرويد
├── package.json
└── .github/workflows/build-apk.yml   بناء APK تلقائي في Actions
```

## التشغيل محليًا
افتح `www/index.html` في المتصفح، أو شغّل خادمًا بسيطًا داخل `www`.

## الاختبارات
```bash
npm test
```

## النشر على GitHub Pages
Settings ← Pages ← Deploy from branch ← main ← اختر مجلد `www` إن ظهر، أو انشر جذر المستودع وافتح `www/`.

## بناء APK
كل push يشغّل workflow في Actions وينتج APK تجريبيًا في Artifacts. النسخة الرسمية تحتاج مفتاح توقيع ثابتًا يضيفه صاحب المشروع كأسرار، ولا يُرفع المفتاح أبدًا للمستودع.

## ملحوظة
لا حاجة لـC++؛ التطبيق ويب أصلي HTML/CSS/JavaScript يُغلَّف بـCapacitor لأندرويد، وهو الأسلوب نفسه المستخدم في تطبيقات عربية كثيرة منشورة.
