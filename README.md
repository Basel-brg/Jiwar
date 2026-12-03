<div align="center" dir="rtl">

<img src="./public/brand/jiwar-logo.svg" alt="جِوار · Jiwar Logo" width="280" />

# جِوار · Jiwar

**الجمعية الذكية للأحياء — منصة الشراء الجماعي الموثّقة قانونياً بتسعير الجملة اللحظي**

[![Next.js 15](https://img.shields.io/badge/Next.js_15-App_Router-16241E?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict_Mode-1B4D3E?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4_RTL-C85A28?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![Prisma + Neon](https://img.shields.io/badge/PostgreSQL-Prisma_%2B_Neon-166534?style=flat-square&logo=postgresql)](https://neon.tech/)
[![Zod + Vitest](https://img.shields.io/badge/Validation_%26_Tests-Zod_%2B_Vitest-B7791F?style=flat-square)](https://vitest.dev/)

</div>

---

## 1. المشكلة والحل (`Problem & Solution`)

### المشكلة الواقعية
يواجه سكان الأحياء السكنية وطلاب الجامعات في سوريا ارتفاعاً حاداً في أسعار السلع الأساسية بالمفرّق (**بطاريات ومستلزمات الطاقة الشمسية، مازوت التدفئة، مونة البيت، واللوازم الجامعية**)، بينما يظل الشراء بسعر الجملة خارج قدرة الأسرة الواحدة. في المقابل، تتم محاولات التجميع الحالية عبر مجموعات واتساب وفيسبوك بطريقة فوضوية تفتقر إلى **التوثيق القانوني للمورّد، شفافية التسعير، ومنع تشتت جيران الحي الواحد**.

### الحل المبتكر في جِوار (`The Jiwar Solution`)
تحويل مفهوم **"الجمعية"** الشامية المتجذر اجتماعياً ونموذج الشراء التشاركي الحديث إلى منصة رقمية موثّقة حسب الحي:
1. **مورّدون مرخّصون قانونياً فقط (`Verified Supplier KYC`):** يسجّل المورّد منشأته ويرفع مستنداته الرسمية (سجل تجاري / رخصة مزاولة)، ولا تُنشر أي من خدماته إلا بعد مراجعة وموافقة الإدارة (`ADMIN`).
2. **هبوط السعر اللحظي للجميع (`Dynamic Wholesale Tiers`):** يختار سكان الحي عرضاً من مورّد معتمد، وكلما انضم جار جديد **ينخفض السعر تلقائياً ولحظياً على جميع المنضمين** وفق شرائح جملة شفافة.
3. **حارس منع تشتيت الحي (`Same-Neighborhood Active Pool Guard`):** عند محاولة فتح جمعية جديدة، يفحص النظام فوراً وجود أي جمعية نشطة ومتاحة للانضمام في **نفس المدينة ونفس الحي** لنفس الغرض، ويوجّه المستخدم للانضمام لجيرانه بدلاً من تشتيت القوة الشرائية بجمعيتين متنافستين.
4. **نقطة استلام موحّدة بكود (`Neighborhood Pickup Pass`):** عند اكتمال العدد يُغلق الطلب تلقائياً ويُشحن دفعة واحدة لنقطة استلام الحي مع التحقق عبر كود استلام فريد (`JW-XXXX`).

---

## 2. التجربة التفاعلية المميزة (`Signature UX Hook`)

- **`Live Price-Drop Ring` (مؤشر هبوط السعر الحي):** عدّاد دائري تفاعلي يعرض الوحدات المحجوزة وشرائح التسعير (`1–3`، `4–7`، `8–10`) بأرقام متساوية العرض (`tabular-nums`) ومحفوظ بخطوط `Alexandria` و `Montserrat ExtraBold`، ويحسب لحظياً أثر انضمامك على تخفيض السعر الفردي وإجمالي المبلغ الذي وفّره الحي بالكامل، متبوعاً بإصدار **تذكرة استلام الحي المختومة (`JW-4829`)**.

---

## 3. المعمارية الهندسية وتدفق النظام (`System Architecture`)

```mermaid
flowchart TD
    Neighbor["ساكن الحي (Guest / Neighbor)"]
    Supplier["المورّد (SUPPLIER)"]
    Admin["إدارة جِوار (ADMIN)"]

    subgraph NextApp["Next.js App Router (Strict TS + RTL UI + REST API)"]
        PublicUI["واجهات الحي: / · /pools/[slug] · /suppliers · /create · /track"]
        SupplierPortal["بوابة المورّد: /suppliers/register · /supplier"]
        AdminPortal["لوحة التحكم الشاملة: /admin"]

        DupGuard["حارس نفس الحي (normalizeArabicLocation + Active Pool Check)"]
        TierEngine["محرك الشرائح الذري (calculatePoolPricing + Prisma $transaction)"]
        AuthGuard["حارس الجلسات والصلاحيات (Argon2id + HttpOnly Cookie + BOLA Guard)"]
    end

    DB[("Neon PostgreSQL (Prisma ORM)")]

    Supplier -->|"1. تسجيل + رفع المستندات القانونية (PENDING)"| SupplierPortal
    Admin -->|"2. مراجعة المستندات وتوثيق المورّد (APPROVED)"| AdminPortal
    Supplier -->|"3. نشر عروض وشرائح الجملة"| SupplierPortal
    Neighbor -->|"4. فتح جمعية من مورّد معتمد"| PublicUI
    PublicUI --> DupGuard
    DupGuard -->|"يوجد جمعية مفتوحة بنفس الحي؟ توجيه للانضمام"| PublicUI
    Neighbor -->|"5. انضمام ذري + إصدار كود JW-XXXX"| TierEngine
    SupplierPortal --> AuthGuard
    AdminPortal --> AuthGuard
    DupGuard --> DB
    TierEngine --> DB
    AuthGuard --> DB
```

---

## 4. مصفوفة الصلاحيات والملكية (`RBAC & Ownership Matrix`)

| المورد / العملية | `Guest / Neighbor` | `SUPPLIER (PENDING)` | `SUPPLIER (APPROVED)` | `ADMIN` |
| --- | --- | --- | --- | --- |
| استعراض الحملات وصفحة المورّدين الموثّقين (`/suppliers`) | `All` (بدون كشف هواتف الجيران) | `All` | `All` | `All` |
| تسجيل حساب مورّد ورفع المستندات القانونية (`/suppliers/register`) | `Create` | `Own Only` (متابعة الحالة / تحديث مستند) | `Own Only` | `All` (قبول / رفض / تجميد) |
| إضافة وتعديل خدمات وعروض الجملة (`/supplier`) | `None` | `None` (مقفول حتى التوثيق) | `Own Only` (خدماته فقط) | `All` |
| فتح جمعية للحي باختيار عرض مورّد معتمد (`/create`) | `Create` (مشروط بفحص نفس الحي) | `Create` | `Create` | `All` |
| الانضمام لحملة وإصدار كود الاستلام (`POST /join`) | `Create` | `Create` | `Create` | `All` |
| تتبع الحصة والخط الزمني بكود الاستلام (`/track`) | `Own Only` (بالكود مع إخفاء الهاتف `0944***123`) | `Own Only` | `Own Only` | `All` |
| تحديث الشحن وتأكيد أكواد الاستلام (`JW-XXXX`) | `None` | `None` | `Own Only` (لجمعياته فقط) | `All` |
| التعديل الشامل للجمعيات والشرائح والأحياء والوقت والمشاركين (`/admin`) | `None` | `None` | `None` | `All` |

---

## 5. تقسيم الفريق على 3 أشخاص بصفر تضارب (`Zero-Conflict Team Split`)

يعمل كل عضو على فرعه المستقل وداخل مساراته الحصرية الموثّقة بالكامل:

| العضو | الفرع (`Branch`) | دليل العمل التفصيلي | النطاق الحصري |
| --- | --- | --- | --- |
| **1. `Frontend Specialist`** | `feat/frontend-ui` | [`docs/team/person-1-frontend.md`](./docs/team/person-1-frontend.md) | الواجهات العامة `RTL`، مؤشر `Live Price-Drop Ring`، صفحة `/suppliers`، صفحة `/create` مع بطاقة تنبيه نفس الحي، وصفحة `/track`. |
| **2. `Backend & Core Engine`** | `feat/backend-core` | [`docs/team/person-2-backend.md`](./docs/team/person-2-backend.md) | `Prisma Schema & Seed`، محرك حساب الشرائح، خوارزمية تطبيع وفحص نفس الحي، Transaction الانضمام الذري، والـ APIs العامة + `Vitest`. |
| **3. `Supplier & Admin Portals`** | `feat/portals-admin` | [`docs/team/person-3-portals-admin.md`](./docs/team/person-3-portals-admin.md) | نظام الجلسات `Argon2id`، تسجيل المورّد ورفع المستندات القانونية، لوحة `/supplier`، ولوحة تحكم `/admin` الشاملة + التوثيق. |

### مراجع التصميم والمواصفات في المستودع
- **الهوية البصرية ونظام الألوان:** [`DESIGN.md`](./DESIGN.md)
- **المواصفات الهندسية الكاملة:** [`docs/spec.md`](./docs/spec.md)
- **خطة التنفيذ المتسلسلة:** [`docs/plan.md`](./docs/plan.md)
- **قواعد الجودة والـ TypeScript الصارم:** [`CLAUDE.md`](./CLAUDE.md)
- **سجل المراجعات الهندسية لمخرجات الذكاء الاصطناعي:** [`docs/ai-decisions.md`](./docs/ai-decisions.md)

---

## 6. التشغيل المحلي ومتغيرات البيئة (`Local Setup`)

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
   | `NEXT_PUBLIC_APP_URL` | الرابط الأساسي للتطبيق بدون `/` في النهاية |

3. تشغيل خادم التطوير والاختبارات:
   ```bash
   npm run dev
   npm run typecheck
   npm test
   ```
