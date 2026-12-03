<div align="center" dir="rtl">

<img src="./public/brand/jiwar-logo.svg" alt="جِوار · Jiwar Logo" width="280" />

# جِوار · Jiwar

**الجمعية الذكية للأحياء — منصة الشراء الجماعي الموثّقة قانونياً بتسعير الجملة اللحظي**

**الرابط الحيّ (Live Demo):** [jiwaro.com](https://jiwaro.com)

[![Live Demo](https://img.shields.io/badge/Live_Demo-jiwaro.com-1B4D3E?style=flat-square&logo=firebase)](https://jiwaro.com)
[![Next.js 15](https://img.shields.io/badge/Next.js_15-App_Router-16241E?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict_Mode-1B4D3E?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4_RTL-C85A28?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![Prisma + Neon](https://img.shields.io/badge/PostgreSQL-Prisma_%2B_Neon-166534?style=flat-square&logo=postgresql)](https://neon.tech/)
[![Firebase Auth](https://img.shields.io/badge/Auth-Firebase_%2B_Argon2id-B7791F?style=flat-square&logo=firebase)](https://firebase.google.com/docs/auth)

</div>

---

## 1. المشكلة والحل (`Problem & Solution`)

### المشكلة الواقعية
يواجه سكان الأحياء السكنية وطلاب الجامعات في سوريا ارتفاعاً حاداً في أسعار السلع الأساسية بالمفرّق (**بطاريات ومستلزمات الطاقة الشمسية، مازوت التدفئة، مونة البيت، واللوازم الجامعية**)، بينما يظل الشراء بسعر الجملة خارج قدرة الأسرة الواحدة. في المقابل، تتم محاولات التجميع الحالية عبر مجموعات واتساب وفيسبوك بطريقة فوضوية تفتقر إلى **التوثيق القانوني للمورّد، شفافية التسعير، جدية الحجوزات، ومنع تشتت جيران الحي الواحد**.

### الحل المبتكر في جِوار (`The Jiwar Solution`)
تحويل مفهوم **"الجمعية"** الشامية المتجذر اجتماعياً ونموذج الشراء التشاركي الحديث إلى منصة رقمية موثّقة حسب الحي:
1. **مورّدون مرخّصون قانونياً فقط (`Verified Supplier KYC`):** يسجّل المورّد منشأته ويرفع مستنداته الرسمية (سجل تجاري / رخصة مزاولة / بطاقة ضريبية)، ولا تُنشر أي من خدماته إلا بعد مراجعة وموافقة الإدارة (`ADMIN`).
2. **هبوط السعر اللحظي للجميع (`Dynamic Wholesale Tiers`):** يختار سكان الحي عرضاً من مورّد معتمد، وكلما انضم جار جديد **ينخفض السعر تلقائياً ولحظياً على جميع المنضمين** وفق شرائح جملة شفافة.
3. **حارس منع تشتيت الحي (`Same-Neighborhood Active Pool Guard`):** عند محاولة فتح جمعية جديدة، يفحص النظام فوراً وجود أي جمعية نشطة ومتاحة للانضمام في **نفس المدينة ونفس الحي** لنفس الغرض، ويوجّه المستخدم للانضمام لجيرانه بدلاً من تشتيت القوة الشرائية بجمعيتين متنافستين.
4. **حسابات موثّقة لجدية الحجوزات (`Mandatory Auth + Firebase Google/Email`):** التصفح مفتوح للجميع، بينما يتطلب إنشاء جمعية أو الانضمام إليها تسجيل الدخول بحساب (عبر البريد الإلكتروني أو **Google** عبر Firebase Auth) مع حفظ نية المستخدم وإعادته تلقائياً لإكمال خطوته (`/login?redirect=...`).
5. **تتبّع التجمّعات المكتملة في انتظار التوصيل (`Delivery & Pickup Tracking`):** عند اكتمال العدد يُغلق التجمّع تلقائياً ويُثبّت السعر النهائي، ويظهر في صفحة **طلباتي والتوصيل (`/my-orders`)** وصفحة **تتبع التوصيل والكود (`/track`)** مع خط زمني من 4 مراحل (`جاري التجميع → اكتمل العدد → في طريق التوصيل → تم التسليم`) وكود استلام فريد (`JW-XXXX`).

---

## 2. التجربة التفاعلية المميزة (`Signature UX Hook`)

- **`Live Price-Drop Ring` (مؤشر هبوط السعر الحي):** عدّاد دائري تفاعلي يعرض الوحدات المحجوزة وشرائح التسعير (`1–3`، `4–7`، `8–10`) بأرقام متساوية العرض (`tabular-nums`) وبخطوط الهوية البصرية `Alexandria` و `Montserrat ExtraBold`، ويحسب لحظياً أثر انضمامك على تخفيض السعر الفردي وإجمالي المبلغ الذي وفّره الحي بالكامل، متبوعاً بإصدار **تذكرة استلام الحي المختومة (`JW-XXXX`)**.

---

## 3. المعمارية الهندسية وتدفق النظام (`System Architecture`)

```mermaid
flowchart TD
    Guest["زائر (Guest)"]
    Resident["ساكن الحي المسجّل (USER)"]
    Supplier["المورّد (SUPPLIER)"]
    Admin["إدارة جِوار (ADMIN)"]

    subgraph FirebaseHost["Firebase App Hosting (Cloud Run · Next.js 15 App Router)"]
        PublicUI["الواجهات العامة: / · /pools · /pools/[slug] · /suppliers · /track"]
        UserUI["بوابة المستخدم: /login · /account · /create · /my-orders"]
        SupplierPortal["بوابة المورّد: /suppliers/register · /supplier"]
        AdminPortal["لوحة التحكم الشاملة: /admin"]

        DupGuard["حارس نفس الحي (normalizeArabicLocation + Active Pool Check)"]
        TierEngine["محرك الشرائح الذري (calculatePoolPricing + Prisma $transaction)"]
        AuthGuard["حارس المصادقة والصلاحيات (Firebase Admin verifyIdToken + Argon2id + HttpOnly Cookie)"]
    end

    FBAuth["Firebase Auth (Google + Email/Password)"]
    DB[("Neon PostgreSQL (Prisma ORM)")]

    Guest -->|"تصفّح الحملات والتجمّعات المكتملة"| PublicUI
    Resident -->|"تسجيل الدخول / إنشاء حساب"| FBAuth
    FBAuth -->|"ID Token"| AuthGuard
    Resident -->|"فتح جمعية / انضمام ذري / تتبع التوصيل"| UserUI
    UserUI --> AuthGuard
    UserUI --> DupGuard
    UserUI --> TierEngine
    Supplier -->|"تسجيل KYC + إدارة العروض وتأكيد الأكواد"| SupplierPortal
    Admin -->|"توثيق المورّدين + الإدارة الشاملة"| AdminPortal
    SupplierPortal --> AuthGuard
    AdminPortal --> AuthGuard
    DupGuard --> DB
    TierEngine --> DB
    AuthGuard --> DB
```

---

## 4. مصفوفة الصلاحيات والملكية (`RBAC & Ownership Matrix`)

| المورد / العملية | `Guest` (زائر) | `USER` (حساب مسجّل) | `SUPPLIER (PENDING)` | `SUPPLIER (APPROVED)` | `ADMIN` |
| --- | --- | --- | --- | --- | --- |
| استعراض الحملات والمورّدين الموثّقين والتجمّعات المكتملة (`/`, `/suppliers`, `/track`) | `All` (بدون كشف هواتف) | `All` | `All` | `All` | `All` |
| فتح جمعية للحي (`/create` · `POST /api/pools`) | `None` (تحويل إلى `/login`) | `Create` (مشروط بفحص نفس الحي) | `Create` | `Create` | `All` |
| الانضمام لحملة وإصدار كود استلام (`POST /api/pools/[slug]/join`) | `None` (تحويل إلى `/login`) | `Create` | `Create` | `Create` | `All` |
| صفحة طلباتي وتتبّع التجمّعات المكتملة (`/my-orders` · `/api/my-orders`) | `None` | `Own Only` | `Own Only` | `Own Only` | `Own Only` |
| إدارة الحساب الشخصي وكلمة المرور (`/account` · `/api/account*`) | `None` | `Own Only` | `Own Only` | `Own Only` | `Own Only` |
| تتبع الحصة بالكود (`/track?code=JW-XXXX`) | `Own Only` (بالكود فقط) | `Own Only` | `Own Only` | `Own Only` | `All` |
| تسجيل مورّد ورفع المستندات القانونية (`/suppliers/register`) | `Create` | `Create` | `Own Only` | `Own Only` | `All` |
| إضافة وتعديل خدمات وعروض الجملة (`/supplier`) | `None` | `None` | `None` (مقفول حتى التوثيق) | `Own Only` | `All` |
| تحديث الشحن وتأكيد أكواد الاستلام (`JW-XXXX`) | `None` | `None` | `None` | `Own Only` | `All` |
| الإدارة الشاملة للجمعيات والشرائح والمورّدين (`/admin`) | `None` | `None` | `None` | `None` | `All` |

---

## 5. أبرز مسارات الـ API (`API Endpoints`)

| المسار | الطريقة | الصلاحية | الوصف |
| --- | --- | --- | --- |
| `/api/health` · `/api/ready` | `GET` | عام | فحص حيوية الخادم وجاهزية الاتصال بـ `Neon PostgreSQL` |
| `/api/auth/firebase` | `POST` | عام | التحقق من `Firebase ID Token` (Google / Email) وربط الهوية بـ `(provider, externalSubject)` |
| `/api/auth/register` · `/api/auth/login` | `POST` | عام | إنشاء حساب مستخدم أو تسجيل الدخول بالبريد وكلمة المرور (`Argon2id`) |
| `/api/auth/me` · `/api/auth/logout` | `GET` / `POST` | مسجّل | قراءة الجلسة الحالية أو تسجيل الخروج وحذف الكوكي |
| `/api/account` · `/api/account/password` | `GET` / `PATCH` | مسجّل | عرض وتحديث بيانات الحساب (الاسم والهاتف) وتغيير كلمة المرور |
| `/api/pools` | `GET` / `POST` | عام / مسجّل | عرض الحملات (`OPEN`, `LOCKED`, `SHIPPING`, `DELIVERED`)، وإنشاء جمعية جديدة (محمي) |
| `/api/pools/check-duplicate` | `GET` | عام | فحص وجود جمعية مفتوحة في نفس المدينة والحي |
| `/api/pools/[slug]` · `/api/pools/[slug]/join` | `GET` / `POST` | عام / مسجّل | تفاصيل الجمعية، والانضمام الذري مع إصدار كود `JW-XXXX` (محمي) |
| `/api/my-orders` | `GET` | مسجّل | حجوزات المستخدم وتجمّعاته المكتملة في انتظار التوصيل والجمعيات التي أنشأها |
| `/api/track/[code]` | `GET` | عام | تتبع الحجز والخط الزمني للتسليم عبر كود `JW-XXXX` |
| `/api/supplier/*` | `GET/POST/PATCH` | `SUPPLIER` | إدارة مستندات KYC، العروض، الشحن، وتأكيد الاستلام |
| `/api/admin/*` | `GET/POST/PATCH/DELETE` | `ADMIN` | توثيق المورّدين والتحكم الكامل بالجمعيات والشرائح والمشاركين |

---

## 6. تقسيم الفريق والمرجعيات (`Team Split & Docs`)

| العضو | الفرع (`Branch`) | دليل العمل التفصيلي | النطاق الحصري |
| --- | --- | --- | --- |
| **1. `Frontend Specialist`** | `feat/frontend-ui` | [`docs/team/person-1-frontend.md`](./docs/team/person-1-frontend.md) | الواجهات العامة `RTL`، الهوية البصرية v1.0، مؤشر `Live Price-Drop Ring`، `/suppliers`، `/create`، `/track`. |
| **2. `Backend & Core Engine`** | `feat/backend-core` | [`docs/team/person-2-backend.md`](./docs/team/person-2-backend.md) | `Prisma Schema & Seed`، محرك الشرائح، حارس نفس الحي، Transaction الانضمام الذري، واختبارات `Vitest`. |
| **3. `Supplier & Admin Portals`** | `feat/portals-admin` | [`docs/team/person-3-portals-admin.md`](./docs/team/person-3-portals-admin.md) | نظام الجلسات `Argon2id` + `Firebase Auth`، تسجيل المورّد وKYC، لوحة `/supplier`، ولوحة `/admin`. |

### مراجع التصميم والمواصفات في المستودع
- **الهوية البصرية ونظام الألوان:** [`DESIGN.md`](./DESIGN.md)
- **المواصفات الهندسية الكاملة:** [`docs/spec.md`](./docs/spec.md)
- **خطة التنفيذ المتسلسلة:** [`docs/plan.md`](./docs/plan.md)
- **قواعد الجودة والـ TypeScript الصارم:** [`CLAUDE.md`](./CLAUDE.md)
- **سجل المراجعات الهندسية لمخرجات الذكاء الاصطناعي:** [`docs/ai-decisions.md`](./docs/ai-decisions.md)

---

## 7. التشغيل المحلي والنشر (`Local Setup & Deployment`)

### التشغيل المحلي
1. استنساخ المستودع وتثبيت الحزم:
   ```bash
   git clone https://github.com/Basel-brg/Jiwar.git
   cd Jiwar
   npm install
   ```
2. إعداد متغيرات البيئة (انسخ `.env.example` إلى `.env` محلياً — لا ترفع `.env` أبداً):
   ```bash
   cp .env.example .env
   ```
   | المتغير | الوصف |
   | --- | --- |
   | `DATABASE_URL` | رابط اتصال `Neon PostgreSQL` المجمّع (`Pooled`) |
   | `DATABASE_URL_UNPOOLED` | رابط اتصال `Neon` المباشر للترحيل (`Migrations`) |
   | `AUTH_SECRET` | مفتاح سري لا يقل عن `32` محرفاً لتوقيع جلسات `HttpOnly` |
   | `ADMIN_SEED_EMAIL` | البريد الأولي لحساب مدير المنصة عند تشغيل `seed` |
   | `ADMIN_SEED_PASSWORD` | كلمة المرور الأولية لمدير المنصة عند تشغيل `seed` |
   | `SUPPLIER_SEED_PASSWORD` | كلمة المرور الموحدة لحسابات المورّدين التجريبيين عند تشغيل `seed` |
   | `NEXT_PUBLIC_APP_URL` | الرابط الأساسي للتطبيق بدون `/` في النهاية |
   | `NEXT_PUBLIC_FIREBASE_API_KEY` | مفتاح تطبيق الويب العام في Firebase |
   | `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | نطاق المصادقة في Firebase (`<project>.firebaseapp.com`) |
   | `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | معرّف مشروع Firebase (`jiwar-sy-2026`) |
   | `NEXT_PUBLIC_FIREBASE_APP_ID` | معرّف تطبيق الويب في Firebase |

3. تطبيق الترحيلات والبذر وتشغيل خادم التطوير والاختبارات:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   npm run dev
   npm run typecheck
   npm test
   npm run build
   ```

### النشر على الإنتاج (`Firebase App Hosting + Neon`)
المشروع منشور ويعمل على النطاق الرسمي **[https://jiwaro.com](https://jiwaro.com)** عبر [`apphosting.yaml`](./apphosting.yaml) و [`firebase.json`](./firebase.json) على مشروع `jiwar-sy-2026` (منطقة `europe-west4`) مع قاعدة بيانات **Neon PostgreSQL** (مبذورة بـ 10 حملات نشطة ومورّدين موثّقين وصور حقيقية في `public/images/pools/`) وتخزين `DATABASE_URL` و `DATABASE_URL_UNPOOLED` و `AUTH_SECRET` في **Cloud Secret Manager**:
```bash
npx -y firebase-tools@latest deploy --only apphosting --project jiwar-sy-2026
```
