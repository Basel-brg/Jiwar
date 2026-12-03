# دليل الشخص الثاني: مهندس الباك إند والمحرك الأساسي (`Person 2 — Backend & Core Engine`)

- **الفرع الخاص بك (`Git Branch`):** `feat/backend-core`
- **دورك باختصار:** أنت صاحب قاعدة البيانات (`Prisma`)، ومحرك حساب شرائح الجملة، وخوارزمية فحص عدم تكرار الجمعيات في نفس الحي، والـ Transaction الذري للانضمام، وجميع الـ REST APIs العامة والاختبارات الآلية (`Vitest`).

---

## 1. الملفات المملوكة لك حصرياً (`Exclusive File Ownership`)

يُسمح لك بالإنشاء والتعديل **فقط** داخل المسارات التالية:
- `prisma/schema.prisma` و `prisma/seed.ts`
- `src/types/contracts.ts` (عقود البيانات المشتركة بالتنسيق مع الفريق)
- `src/lib/env.ts`, `src/lib/prisma.ts`, `src/lib/pricing.ts`, `src/lib/location.ts`, `src/lib/api-client.ts`, `src/lib/pickup-code.ts`
- `src/modules/pools/server/*` و `src/modules/participation/server/*`
- `src/app/api/pools/route.ts` (`GET`, `POST`)
- `src/app/api/pools/check-duplicate/route.ts` (`GET`)
- `src/app/api/pools/[slug]/route.ts` (`GET`)
- `src/app/api/pools/[slug]/join/route.ts` (`POST`)
- `src/app/api/suppliers/route.ts` (`GET` — يرجع المورّدين بحالة `APPROVED` وخدماتهم الفعالة فقط)
- `src/app/api/track/[code]/route.ts` (`GET`)
- `src/app/api/health/route.ts` و `src/app/api/ready/route.ts`
- `tests/*` (`Vitest` unit & integration logic tests)

---

## 2. المهام الهندسية المطلوبة منك بالتفصيل

### أ) مخطط البيانات والبيانات الأولية الواقعية (`Prisma + Seed`)
- بناء جميع الجداول بعلاقات `ON DELETE` صريحة وفهارس على `(normalizedLocationKey, status)` و `slug` و `pickupCode`.
- كتابة `prisma/seed.ts` يزرع: حساب `ADMIN`، 4 مورّدين موثّقين (`APPROVED`) مع مستنداتهم القانونية وعروض الجملة وشرائحها، طلب مورّد معلّق (`PENDING`) ليختبره الأدمن مباشرة أمام اللجنة، و6 جمعيات أحياء حقيقية بصور `unsplash_cli`.

### ب) محرك التسعير وتطبيع الأحياء (`src/lib/pricing.ts` & `src/lib/location.ts`)
- `calculatePoolPricing(basePriceCents, tiers, claimedUnits)`: يرجع السعر الحالي للفرد، الشريحة التالية وكم وحدة متبقية لفتحها، نسبة الخصم، وإجمالي المبلغ الذي وفّره الحي حتى اللحظة (`(basePriceCents - activePriceCents) * claimedUnits`).
- `normalizeArabicLocation(city, neighborhood)`: يوحّد الكتابة العربية (`حي الشهباء` = `الشهباء`، توحيد الهمزات والتاء المربوطة والمسافات) لتوليد `normalizedLocationKey` دقيق يمنع التحايل.

### ج) فحص الجمعية النشطة في نفس الحي (`GET /api/pools/check-duplicate` & `POST /api/pools`)
- التحقق من أن `serviceId` يعود لمورّد بحالة `APPROVED` وخدمة فعالة (`isActive: true`) — وسحب الأسعار والشرائح من قاعدة البيانات حصراً (عدم الثقة بأي سعر قادم من الكلاينت).
- البحث عن أي جمعية في **نفس المدينة ونفس الحي (`normalizedLocationKey`)** بحالة `OPEN` وفيها مقاعد متاحة (`claimedUnits < maxUnits`) ولم ينتهِ وقتها (`expiresAt > now`):
  - إذا كانت لنفس `serviceId`: يُرجع `POST /api/pools` كود `409 Conflict` مع `{ code: "ACTIVE_POOL_IN_NEIGHBORHOOD", existingPool }` ليُوجَّه المستخدم للانضمام إليها.
  - إذا كانت لنفس `category` في نفس الحي: يُنبّه المستخدم في `check-duplicate` ويمنع الإنشاء إلا مع تأكيد صريح أن السلعة مختلفة.

### د) الانضمام الذري وحماية الخصوصية (`POST /api/pools/[slug]/join` & `GET /api/track/[code]`)
- تنفيذ الانضمام داخل `prisma.$transaction`: قراءة الجمعية، رفض الانضمام إذا أُغلقت أو انتهى وقتها أو تجاوزت `claimedUnits + units > maxUnits` (`409 Conflict`)، توليد `pickupCode` فريد (`JW-XXXX`)، وتحويل الحالة تلقائياً إلى `LOCKED` مع سجل `PoolStatusLog` عند اكتمال العدد.
- عدم إرجاع أرقام هواتف المشاركين كاملة في أي مسار عام (`maskPhone("0944555123") -> "0944***123"` في التتبع، واسم مختصر فقط في تفاصيل الجمعية).
