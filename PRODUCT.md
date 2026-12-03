# PRODUCT.md — جِوار (Jiwar)

## Product Identity
- **Arabic Name:** جِوار
- **Latin Name:** Jiwar
- **Tagline:** الجمعية الذكية لأحياء سوريا — تسعير الجملة اللحظي من مورّدين موثّقين قانونياً
- **Platform:** Responsive RTL-first Web Application (`Next.js App Router`, Mobile + Desktop PWA-ready)

## Problem & Audience
Syrian households and university students face steep retail markups on essential goods (solar batteries & inverters, heating fuel/mazout, pantry staples/mouneh, and student supplies), while wholesale pricing requires bulk orders beyond one family's budget. Informal WhatsApp/Facebook group-buying lacks legal supplier verification, transparent tier pricing, or guaranteed pickup coordination.

### Core Actors
1. **Neighbor (`Guest` / `Participant`):** Explores active neighborhood pools, joins instantly with name + phone to unlock lower wholesale price tiers for everyone in the neighborhood, receives a verifiable `Pickup Code` (`JW-XXXX`), or initiates a new neighborhood pool strictly from approved supplier offerings (guarded by the **Same-Neighborhood Active Pool Check**).
2. **Supplier (`SUPPLIER`):** Registers business details and uploads official legal/commercial KYC documents (`PENDING`), awaits Admin verification (`APPROVED`), publishes wholesale service offerings with tiered pricing, and manages shipping status and pickup code confirmations strictly for their own pools (`Own Only`).
3. **Platform Admin (`ADMIN`):** Reviews supplier legal documents (`Approve` / `Reject` / `Suspend`), exercises full CRUD control over all pools, price tiers, neighborhoods, deadlines, shipping statuses, and participant pickup verifications, and monitors neighborhood-wide savings KPIs.

## Signature UX Hook
- **Interactive Live Price-Drop Ring (`مؤشر هبوط السعر الحي`):** An architectural radial gauge displaying real-time claimed units against wholesale price tiers (`1–3`, `4–7`, `8–10`), paired with an interactive preview (*"انضمامك الآن يخفض السعر على كل الجيران إلى $82 ويوفر للحي $91"*) and a perforated digital **Neighborhood Pickup Pass (`تذكرة استلام الحي — JW-4829`)**.
- **Same-Neighborhood Anti-Fragmentation Guard:** Live check during pool creation ensuring neighbors in the exact same `city + neighborhood` unite into an existing open pool rather than splitting buying power across duplicate pools.
