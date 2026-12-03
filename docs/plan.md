# خطة التنفيذ الهندسية — جِوار (Jiwar)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** بناء منصة **جِوار (`Jiwar`)** للشراء الجماعي الموثّق للأحياء مع تسعير الجملة اللحظي، فحص عدم تكرار الجمعيات في نفس الحي، توثيق المورّدين قانونياً، ولوحة تحكم شاملة للأدمن.

**Architecture:** تطبيق `Next.js App Router` موحّد بـ `Strict TypeScript` مقسّم إلى 3 نطاقات ملكية معزولة (`Frontend UI`، `Backend Core & DB`، `Supplier/Admin Portals`) تتواصل عبر عقود ثابتة في `src/types/contracts.ts` و `Zod` schemas بصفر تضارب دمج (`Zero Merge Conflicts`).

**Tech Stack:** `Next.js 16 (App Router)`, `TypeScript (Strict)`, `Tailwind CSS v4`, `Prisma ORM`, `PostgreSQL (Neon)`, `Zod`, `Argon2`, `Lucide React`, `Vitest`.

**Spec:** `docs/spec.md`

## Global Constraints
- اللغة والاتجاه: واجهة عربية أصيلة `<html lang="ar" dir="rtl">` بخطي `Readex Pro` و `IBM Plex Sans Arabic` وأرقام `tabular-nums`.
- الأمان والأنواع: منع `any` و `as Type` و `!` منعاً باتاً؛ التحقق من جميع المدخلات عبر `Zod .strict()`؛ تشفير كلمات المرور بـ `Argon2id` وجلسات `HttpOnly`.
- قواعد العمل: لا يمكن فتح جمعية إلا من خدمات مورّد بحالة `APPROVED`؛ فحص صارم لوجود جمعية نشطة متاحة في **نفس الحي** قبل الإنشاء؛ قفل ذري `prisma.$transaction` عند الانضمام.

## Review Focus
1. تطبيع أسماء الأحياء العربية (`حي الشهباء` مقابل `الشهباء`) لضمان عدم إفلات جمعية مكررة في نفس الحي بسبب اختلاف همزة أو كلمة "حي".
2. سباق الانضمام المتزامن (`Race Condition`) على آخر حصة متبقية في الجمعية — يجب أن تنجح حصة واحدة ويرجع الطلب الآخر `409 Conflict`.
3. محاولة مورّد بحالة `PENDING` أو `REJECTED` نشر خدمة أو تعديل جمعية مورّد آخر (`BOLA`) — يجب إرجاع `403 Forbidden`.
4. حماية خصوصية أرقام هواتف الجيران في `GET /api/pools/[slug]` و `GET /api/track/[code]`.
5. تعديل الأدمن لشرائح التسعير أو الحد الأقصى للوحدات دون كسر الحجوزات القائمة (`maxUnits >= claimedUnits`).

---

## المراحل المتسلسلة (للربط المتوازي بين 3 أعضاء)

### Task 1: التأسيس والهوية والنموذج الأولي للشاشة الرئيسية (`Brand & Home Prototype Gate`)
- [x] تهيئة `PRODUCT.md`، `DESIGN.md`، `CLAUDE.md`، `.env.example`، وملفات تقسيم الفريق `docs/team/person-1..3.md`.
- [ ] تهيئة مشروع `Next.js + Tailwind + Strict TS` وجلب صور حقيقية عبر `unsplash_cli`.
- [ ] تصميم شعار `SVG` مخصص لمنصة **جِوار (`Jiwar`)** + `Favicon` (`src/app/icon.svg`) وبناء النموذج الحي للشاشة الرئيسية مع مؤشر **`Live Price-Drop Ring`** التفاعلي ومعاينته بالمتصفح لأخذ موافقة المستخدم.
- [ ] بعد موافقة الهوية: رفع `Stage-1 README.md` على `GitHub` (`Basel-brg/Jiwar`).

### Task 2: مسار الشخص الثاني — قاعدة البيانات، محرك الشرائح، فحص نفس الحي، والـ APIs العامة (`Person 2 — Backend`)
- [ ] بناء `prisma/schema.prisma` وتنفيذ `migrate` + `prisma/seed.ts` (حساب أدمن، 4 مورّدين موثّقين + طلب مورّد معلّق بمستندات قانونية، و6 جمعيات واقعية في حلب ودمشق وحمص).
- [ ] بناء `src/lib/pricing.ts` (`calculatePoolPricing`) و `src/lib/location.ts` (`normalizeArabicLocation`, `findActiveNeighborhoodPool`) وتغطيتهما باختبارات `Vitest`.
- [ ] بناء مسارات `GET/POST /api/pools`, `GET /api/pools/check-duplicate`, `GET /api/pools/[slug]`, `POST /api/pools/[slug]/join` (Transaction ذري), `GET /api/suppliers`, `GET /api/track/[code]`, `/api/health`, `/api/ready`.

### Task 3: مسار الشخص الأول — الواجهات التفاعلية الكاملة (`Person 1 — Frontend`)
- [ ] ربط الصفحة الرئيسية (`/`) بالفلاتر المتزامنة مع الـ URL (`?city=&neighborhood=&category=&q=`).
- [ ] بناء صفحة تفاصيل الجمعية (`/pools/[slug]`) مع **`Live Price-Drop Ring`**، محاكي التوفير التفاعلي، نموذج الانضمام الفوري، وتذكرة الاستلام القابلة للنسخ والمشاركة (`JW-XXXX`).
- [ ] بناء صفحة المورّدين الموثّقين (`/suppliers`)، وصفحة فتح جمعية جديدة (`/create`) المربوطة حصراً بخدمات المورّدين المعتمدين مع **بطاقة التنبيه الفوري لوجود جمعية نشطة في نفس الحي**، وصفحة التتبع (`/track`).

### Task 4: مسار الشخص الثالث — بوابة المورّد والتوثيق القانوني ولوحة الأدمن الشاملة (`Person 3 — Portals & Admin`)
- [ ] بناء نظام جلسات الدخول المحمي (`/api/auth/login`, `/api/auth/logout`, `/api/auth/me`) وصفحة تسجيل المورّد مع رفع المستندات القانونية (`/suppliers/register`).
- [ ] بناء لوحة المورّد (`/supplier`) لإدارة عروض الجملة وتحديث شحن جمعياته وتأكيد أكواد الاستلام (`Own Only`).
- [ ] بناء لوحة تحكم الأدمن الشاملة (`/admin`): طابور مراجعة المستندات القانونية للمورّدين (`Approve/Reject/Suspend`)، التعديل الشامل على الجمعيات والشرائح والأحياء والوقت (`Full CRUD`)، إدارة المشاركين وأكواد الاستلام، ومؤشرات التوفير الكلي.
- [ ] التحقق النهائي (`npm run typecheck && npm test && npm run build`) وتحديث `README.md` و `docs/ai-decisions.md`.
