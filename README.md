# صيدليات HMR — منصة تجربة العميل (HMR Pharmacies CX)

**Unique Solutions, Distinct Care**

منصة ثنائية اللغة (العربية RTL / الإنجليزية LTR) لجمع تقييمات عملاء الفروع عبر شاشة **Kiosk** وعرضها وتحليلها في **لوحة تحكم إدارية**، مع تقارير قابلة للطباعة والتصدير (XLSX / CSV) وإدارة صلاحيات وصلاحيات مستخدمين.

> **الهوية والشعار:** اسم العلامة **صيدليات HMR** (بالإنجليزية: HMR Pharmacies) وشعارها النصي **Unique Solutions, Distinct Care**، والشعار الرسمي `public/logo.jpg` مستخدم في شاشة التحميل (App Loader وKiosk Boot) والشريط الجانبي وشاشات الدخول والكشك وتقرير الطباعة وأيقونة المتصفح. أسماء الفروع المعروضة تبدأ بـ HMR.
>
> **الهوية البصرية:** Dark Emerald & Luxury Gold — خلفيات زمردية داكنة، أسطح خضراء متدرجة، ذهبي كلون أساسي للعناصر المهمة والأزرار الرئيسية، mint/emerald للحالات الإيجابية والتفاعلية، والأحمر للتنبيهات والأخطاء فقط.

---

## التقنيات

| الطبقة | التقنية |
| --- | --- |
| الإطار | Next.js 14.2 (App Router) + React 18 + TypeScript |
| التنسيق | Tailwind CSS 3.4 + CSS Variables مركزية (`src/app/globals.css`) |
| الحركة | Framer Motion (مع دعم `prefers-reduced-motion`) |
| الرسوم البيانية | Recharts |
| قاعدة البيانات | Turso/libSQL على Vercel، وSQLite محلية للتطوير |
| التحقق | Zod |
| التصدير | ExcelJS (`xlsx`) + CSV (بترميز UTF-8 مع BOM) |
| الخطوط | Cairo Variable (عربي) + Inter Variable (لاتيني) |
| الأيقونات | Lucide React |

---

## التشغيل السريع

```bash
npm install
npm run dev        # http://localhost:3000
```

- `/` يعيد التوجيه تلقائيًا إلى `/kiosk`.
- تُنشأ قاعدة البيانات وتُزرع تلقائيًا عند أول طلب إذا كانت فارغة (7 فروع، 3 مستخدمين، بيانات تقييمات لحوالي 180 يومًا، إعدادات Kiosk).
- لإعادة تهيئة قاعدة البيانات بالكامل:

```bash
npm run db:reset
```

> ملاحظة: أوقف خادم التطوير قبل `db:reset` على Windows لأن الملف يكون مفتوحًا. يمكن تغيير مجلد البيانات عبر متغير البيئة `SANA_DATA_DIR` (الافتراضي: `./data`).

### قاعدة البيانات على Vercel

تستخدم كل دوال Vercel قاعدة Turso/libSQL مشتركة لحفظ بيانات الحسابات والفروع والتقييمات والإعدادات والجلسات. أنشئ قاعدة Turso، ثم ضع بيانات الاتصال في `.env.local` محليًا وفي إعدادات مشروع Vercel:

```text
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
```

قبل النشر لأول مرة، استورد قاعدة المشروع الحالية إلى Turso:

```bash
npm run db:import-turso
```

يستورد الأمر `data/sana.db` دون نسخ الجلسات، ويتوقف إذا وجد بيانات تطبيق موجودة في Turso. ملف `.env.local` مستثنى من Git. أضف المتغيرين إلى Vercel لبيئة Production ثم أعد النشر. محليًا، يستخدم التطبيق `data/sana.db` وينشئ بيانات العرض تلقائيًا إذا كانت قاعدة البيانات فارغة.

### أوامر أخرى

```bash
npm run typecheck  # فحص أنواع TypeScript
npm run build      # بناء الإنتاج
npm run start      # تشغيل نسخة الإنتاج على المنفذ 3000
npm run lint       # ESLint الخاص بـ Next.js
```

---

## حسابات العرض التجريبية

كلمة المرور للجميع: `Sana@2026` (بيانات الدخول التجريبية وبريدها محفوظة كما هي للتوافق مع الحسابات والاختبارات الحالية، بينما تظهر العلامة الجديدة `HMR` في كل الواجهات.)

| البريد الإلكتروني | الدور | الصلاحيات |
| --- | --- | --- |
| `admin@sana-pharmacy.com` | Admin | كل شيء: لوحة التحكم، الفروع (إنشاء/تعديل/حذف)، الإعدادات، إدارة الفريق، التقارير والتصدير |
| `manager@sana-pharmacy.com` | Manager | عرض جميع الصفحات، تحديث حالة الملاحظات، تعديل/تفعيل الفروع (بدون حذف)، حفظ الإعدادات، التقارير والتصدير |
| `viewer@sana-pharmacy.com` | Viewer | قراءة فقط: لوحة التحكم، الملاحظات، التحليلات، الفروع، التقارير والتصدير — بدون أي تعديل |

---

## الصفحات

| المسار | الوصف |
| --- | --- |
| `/kiosk` | شاشة العميل: اختيار الفرع (أو تمرير `?branch=CODE`)، اختيار التقييم العام (1–5)، تقييم الخدمات (السرعة، الموظفون، التوفر، النظافة)، ملاحظة ووسوم، ثم شاشة شكر مع إعادة تعيين تلقائية بعد الخمول. تدعم ملء الشاشة، ودعم اللمس، ومنع الإرسال المكرر عبر `sessionToken`. |
| `/login` | تسجيل دخول الموظفين مع حماية من المحاولات المتكررة وتحويل آمن إلى `next`. |
| `/admin` | نظرة عامة: مؤشرات الأداء، الاتجاه اليومي، أحدث الملاحظات، الفروع، تنبيهات. |
| `/admin/feedback` | قائمة الملاحظات مع بحث وتصفية (الحالة، الفرع، التقييم، الانتباه) وترتيب وتقسيم صفحات، ونافذة تفاصيل لتغيير الحالة. |
| `/admin/analytics` | تحليلات متقدمة: اتجاهات، توزيع الخدمات، خريطة حرارية لأيام الأسبوع، وسوم، مقارنة فروع. |
| `/admin/branches` | إدارة الفروع مع إحصاءات ومؤشرات مصغرة لكل فرع. |
| `/admin/reports` | تقارير (ملخص / تفصيلي / الفروع) لفترة زمنية وفرع محدد، مع تصدير XLSX/CSV وطباعة. |
| `/admin/settings` | إعدادات Kiosk: مدة الخمول، مدة شاشة الشكر، وإعدادات أخرى. |
| `/admin/team` | إدارة المستخدمين — لمدير النظام فقط (حماية من إلغاء تنشيط النفس أو تغيير الدور الذاتي أو إزالة آخر Admin). |

---

## واجهات API

جميع الاستجابات بصيغة JSON، والأخطاء بالشكل:

```json
{ "error": { "code": "validation_error", "message": "...", "fields": { "code": "..." } } }
```

| الطريقة | المسار | الصلاحية |
| --- | --- | --- |
| `POST` | `/api/auth/login` | عام |
| `POST` | `/api/auth/logout` | عام |
| `GET` | `/api/auth/me` | مصادَق |
| `GET` | `/api/kiosk/config` | عام (بدون بيانات اتصال/عناوين) |
| `POST` | `/api/feedback` | عام (idempotent عبر `sessionToken`) |
| `GET` | `/api/feedback` | مصادَق — بحث/تصفية/ترتيب/صفحات |
| `GET` | `/api/feedback/:id` | مصادَق |
| `PATCH` | `/api/feedback/:id` | Admin / Manager |
| `GET` | `/api/analytics` | مصادَق |
| `GET` / `POST` | `/api/branches` | عرض: مصادَق — إنشاء: Admin |
| `PATCH` / `DELETE` | `/api/branches/:id` | تعديل: Admin / Manager — حذف: Admin (يُمنع إذا كان للفرع ملاحظات) |
| `GET` / `PATCH` | `/api/settings` | قراءة: مصادَق — تعديل: Admin / Manager |
| `GET` / `POST` | `/api/users` | Admin فقط |
| `PATCH` | `/api/users/:id` | Admin فقط |
| `GET` | `/api/reports/summary` | مصادَق |
| `GET` | `/api/reports/export` | مصادَق (`format=csv` أو `format=xlsx`) |

---

## الهوية البصرية والثيم

- **المصدر الوحيد للحقيقة** هو متغيرات CSS في `src/app/globals.css`:

```css
--bg:#06180f;        --bg-2:#0a2216;      --surface:#0e2d1e;   --surface-2:#143a28;
--line:rgba(217,180,90,.24);              --line-2:rgba(255,255,255,.08);
--gold:#d9b45a;      --gold-2:#f6dd98;    --gold-3:#a9822b;
--mint:#2fcf85;      --mint-2:#8ff0c0;    --emerald:#0f8a4f;   --emerald-2:#1fbf75;
--red:#e23b44;       --red-2:#ff6b73;
--text:#eef7f1;      --muted:#a6c0b2;
```

- `tailwind.config.ts` يعيد تعريف مقاييس الألوان الدلالية (`brand`, `gold`, `ink`, `surface`, `canvas`, `bg2`, `line`, `danger`, `warn`, `info`) لتشير إلى متغيرات CSS نفسها، مع استخدام `rgb(var(--…-rgb) / <alpha-value>)` لدعم تعديلات الشفافية مثل `bg-surface/80`.
- الخطوط: `Cairo Variable` للعربية و`Inter Variable` للاتينية، مُستوردة عبر `@fontsource-variable` ومُعرّفة كمتغيرات `--f-head` / `--f-body`.
- يجب أن يبقى أي لون جديد مشتقًا من هذه اللوحة؛ لا تُضاف قيم hex عشوائية داخل المكونات.
- `src/components/brand/logo.tsx` هو مصدر اسم العلامة والشعار النصي ومسار `logo.jpg`؛ `LogoMark` يعرض اقتطاعًا مربّعًا واضحًا من الشعار الرسمي، بينما تعرض شاشة التحميل والتقارير الشعار الكامل.
- ملفات التصدير تُسمّى الآن `hmr-report-...` / `hmr-feedback-...`، وبيانات Creator في Excel وترويسة التقارير تستخدم علامة HMR.
- شريط التمرير، التحديد، حلقات التركيز (`:focus-visible`)، الحقول، القوائم المنسدلة، التقويمات، الرسوم البيانية، وطباعة التقارير كلها منسقة ضمن نفس الهوية.
- احترام `prefers-reduced-motion` مطبق في `globals.css`.

---

## بنية المشروع (مختصر)

```text
src/
  app/
    layout.tsx, globals.css, page.tsx, not-found.tsx
    kiosk/page.tsx
    login/page.tsx
    admin/{page,feedback,analytics,branches,reports,settings,team}/page.tsx
    api/...                 # Route handlers (REST)
  components/
    admin/                  # لوحة التحكم: الجداول، الرسوم، التقارير، الإعدادات، الفريق
    kiosk/                  # تجربة Kiosk: الوجوه، الخلفيات، الخطوات
    auth/                   # شاشة الدخول
    brand/                  # الشعار ومؤشر التحميل
    providers/              # I18n + Toasts + Confirm
    ui/                     # الأزرار، الحقول، النوافذ، Skeleton، Toasts
  lib/
    db.ts, seed.ts          # SQLite + الزراعة الأولية
    auth.ts, password.ts    # الجلسات (كوكي HttpOnly) وكلمات المرور
    analytics.ts, feedback-service.ts, branches-service.ts, users-service.ts
    api.ts, client-api.ts   # معالجة الأخطاء والتحقق
    tags.ts, types.ts, utils.ts, motion.ts
scripts/
  reset-db.ts               # npm run db:reset
data/
  sana.db                   # قاعدة البيانات (تُنشأ تلقائيًا)
```

- أسماء الملفات والمكونات تتبع نمط `*-view.tsx` لصفحات لوحة التحكم.
- كوكي الجلسة: `sana_session` (HttpOnly, SameSite=Lax, 7 أيام، وتُخزَّن بصمة SHA-256 فقط في جدول `sessions`).
- كوكي اللغة: `sana_lang` (`ar` افتراضيًا أو `en`).

---

## ملاحظات التحقق والاختبار

- تم التحقق من تدفقات API كاملة عبر سكربت E2E: المصادقة والأدوار، Kiosk والإرسال المكرر، الفلاتر والبحث والصفحات، التحليلات، الفروع CRUD، الإعدادات، التقارير والتصدير، وإدارة الفريق، وتسجيل الخروج وإبطال الجلسات.
- `npm run typecheck` يمر بدون أخطاء.
- تصميم الطباعة في `globals.css` يعزل `#report-print-area` لطباعة التقرير بهويته الداكنة مع ألوان دقيقة (`print-color-adjust: exact`).
- لا تُستخدم `alert` / `confirm` / `prompt` الأصلية؛ كافة التنبيهات والنوافذ مخصّصة ومتناسقة مع الثيم.
