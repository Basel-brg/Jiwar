# وثيقة المواصفات الهندسية الكاملة — جِوار (Jiwar)

## 1. الرؤية والهدف
منصة شراء جماعي موثّقة قانونياً للأحياء السورية (**الجمعية الذكية × تسعير الجملة اللحظي**). تربط سكان الحي الواحد بمورّدين معتمدين قانونياً لشراء السلع الأساسية (طاقة شمسية، مازوت تدفئة، مونة، مستلزمات جامعية) بسعر الجملة التدريجي مع تسليم موحّد في نقطة الحي عبر كود استلام (`JW-XXXX`).

---

## 2. مصفوفة الصلاحيات (`RBAC & Ownership Matrix`)

| المورد / العملية | `Guest / Neighbor` | `SUPPLIER (PENDING/REJECTED)` | `SUPPLIER (APPROVED)` | `ADMIN` |
| --- | --- | --- | --- | --- |
| استعراض الحملات، الفلترة، ومعاينة الشرائح (`/`, `/pools/[slug]`) | `All` (أسماء مختصرة، بلا هواتف) | `All` | `All` | `All` |
| استعراض المورّدين الموثّقين وخدماتهم (`/suppliers`) | `All` (`APPROVED` فقط) | `All` | `All` | `All` |
| تسجيل مورّد ورفع المستندات القانونية (`/suppliers/register`) | `Create` | `Own Only` (حالة الطلب / إعادة رفع مستند) | `Own Only` | `All` (قبول / رفض / تجميد) |
| إضافة وتعديل خدمات وعروض الجملة (`/supplier`) | `None` | `None` | `Own Only` | `All` |
| فتح جمعية للحي من خدمة مورّد موثّق (`/create`) | `Create` (مشروط بفحص نفس الحي) | `Create` | `Create` | `All` |
| الانضمام لحملة وإصدار كود الاستلام (`POST /join`) | `Create` | `Create` | `Create` | `All` |
| تتبع الحصة عبر كود الاستلام (`/track`) | `Own Only` (بالكود، مع إخفاء الهاتف `0944***123`) | `Own Only` | `Own Only` | `All` |
| تحديث الشحن وتأكيد أكواد الاستلام (`isPickedUp`) | `None` | `None` | `Own Only` (لجمعياته فقط) | `All` |
| التعديل الشامل للجمعيات، الشرائح، الأحياء، والوقت (`/admin`) | `None` | `None` | `None` | `All` |

---

## 3. مخطط البيانات الكامل (`Prisma Schema`)

- **`AccountUser`:** حسابات الدخول المحمية (`id`, `email`, `passwordHash` بـ `Argon2id`, `role`: `SUPPLIER | ADMIN`, `createdAt`).
- **`Supplier`:** ملف المورّد (`id`, `userId`, `companyName`, `contactName`, `phone`, `citiesCovered[]`, `bio`, `verificationStatus`: `PENDING | APPROVED | REJECTED | SUSPENDED`, `rejectionReason?`, `verifiedAt?`).
- **`LegalDocument`:** المستندات القانونية للمورّد (`id`, `supplierId`, `docType`: `COMMERCIAL_REGISTRY | OPERATING_LICENSE | TAX_ID`, `title`, `fileDataUrl` / `fileUrl`, `mimeType`, `fileSizeBytes`, `uploadedAt`).
- **`SupplierService`:** كتالوج خدمات الجملة للمورّد المعتمد (`id`, `supplierId`, `title`, `description`, `category`: `SOLAR | FUEL | GROCERIES | UNIVERSITY`, `unitLabel`, `imageUrl`, `basePriceCents`, `maxUnits`, `isActive`, `tiers`: `ServicePriceTier[]`).
- **`Pool`:** جمعية الحي (`id`, `slug`, `serviceId`, `supplierId`, `title`, `description`, `category`, `unitLabel`, `city`, `neighborhood`, `normalizedLocationKey`, `pickupPoint`, `imageUrl`, `basePriceCents`, `maxUnits`, `claimedUnits`, `status`: `OPEN | LOCKED | SHIPPING | DELIVERED`, `expiresAt`, `tiers`: `PriceTier[]`, `participations`: `Participation[]`, `statusLogs`: `PoolStatusLog[]`).
- **`Participation`:** انضمام الجار (`id`, `poolId`, `neighborName`, `phone`, `units`, `pickupCode` بصيغة `JW-XXXX`, `isPickedUp`, `pickedUpAt?`, `createdAt`).

---

## 4. الخوارزميات الحرجة (`Core Invariants`)

### أ) خوارزمية فحص الجمعية المتاحة في نفس الحي (`Same-Neighborhood Active Pool Guard`)
1. تطبيع المدينة والحي عبر `normalizeArabicLocation(city, neighborhood)`:
   - إزالة البادئات العامة (`حي `، `حارة `، `منطقة `) عند المقارنة، توحيد الألف (`أ/إ/آ ← ا`) والتاء المربوطة (`ة ← ه`) والياء (`ى ← ي`) وإزالة التشكيل والمسافات المتكررة.
2. البحث عن أي `Pool` يحقق **جميع الشروط معاً**:
   - `normalizedLocationKey === targetKey` (**نفس المدينة ونفس الحي حصراً**)
   - `status === "OPEN"`
   - `claimedUnits < maxUnits`
   - `expiresAt > new Date()`
   - تطابق `serviceId === selectedServiceId` (تطابق تام — يُمنع قطعيّاً `409 Conflict` ويُحوّل للجمعية القائمة)، أو تطابق نفس `category` في نفس الحي (يعرض بطاقة التحذير ويقترح الانضمام للجمعية القائمة أولاً، ولا يسمح بالإنشاء إلا إذا كانت خدمة مورّد مختلفة تماماً بتأكيد `confirmDistinctService: true`).

### ب) الانضمام الذري وحساب الشرائح (`Atomic Join & Tier Pricing`)
- تُحسب الشريحة النشطة دائماً على السيرفر: أعلى شريحة تحقق `claimedUnits >= tier.minUnits`، وإلا `basePriceCents`.
- `POST /api/pools/[slug]/join` يعمل داخل `prisma.$transaction`: يعيد قراءة `Pool`، يتأكد من بقاء المقاعد والوقت، يزيد `claimedUnits`، يولّد `pickupCode` فريداً (`JW-4829`)، وإذا وصل `claimedUnits === maxUnits` يغيّر `status` إلى `LOCKED` ويسجّل `PoolStatusLog` تلقائياً.
