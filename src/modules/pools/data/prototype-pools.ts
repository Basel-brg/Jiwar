import { calculatePoolPricing } from "@/lib/pricing";
import type { PoolSummaryCardContract, PriceTierContract } from "@/types/contracts";

function makePool(
  raw: Omit<PoolSummaryCardContract, "pricing">
): PoolSummaryCardContract {
  return {
    ...raw,
    pricing: calculatePoolPricing(raw.basePriceCents, raw.tiers, raw.claimedUnits),
  };
}

export const HERO_DEMO_TIERS: readonly PriceTierContract[] = [
  { id: "t1", minUnits: 1, priceCents: 9500 },
  { id: "t2", minUnits: 4, priceCents: 8200 },
  { id: "t3", minUnits: 8, priceCents: 7000 },
];

export const PROTOTYPE_POOLS: readonly PoolSummaryCardContract[] = [
  makePool({
    id: "pool-shahba-solar",
    slug: "shahba-lithium-solar-200ah",
    title: "بطارية طاقة شمسية أنبوبية 200Ah كفالة سنتين",
    description:
      "توريد مباشر من مستودع الوكيل المعتمد مع فحص فولتاج عند نقطة التسليم في حي الشهباء.",
    category: "SOLAR",
    unitLabel: "بطارية 200Ah",
    city: "حلب",
    neighborhood: "حي الشهباء",
    pickupPoint: "ساحة حي الشهباء — أمام صيدلية الشهباء (السبت 5:00 م)",
    supplierId: "sup-nour",
    supplierName: "شركة النور للطاقة البديلة",
    supplierVerified: true,
    imageUrl: "/images/pools/solar-battery.jpg",
    basePriceCents: 9500,
    maxUnits: 10,
    claimedUnits: 6,
    status: "OPEN",
    expiresAt: "2026-12-05T18:00:00.000Z",
    tiers: [...HERO_DEMO_TIERS],
  }),
  makePool({
    id: "pool-mezzeh-fuel",
    slug: "mezzeh-heating-fuel-200l",
    title: "حصة مازوت تدفئة نقي (برميل 200 لتر) مع تعبئة بالحي",
    description:
      "صهريج موثّق بعدّاد رقمي مختوم يصل مباشرة لحارة المزة فيلات غربية لتوفير أجور النقل الفردي.",
    category: "FUEL",
    unitLabel: "حصة 200 لتر",
    city: "دمشق",
    neighborhood: "المزة",
    pickupPoint: "المزة فيلات غربية — جانب فرن السلام (الجمعة 3:00 م)",
    supplierId: "sup-sham-energy",
    supplierName: "مؤسسة الشام للمحروقات المرخّصة",
    supplierVerified: true,
    imageUrl: "/images/pools/heating-fuel.jpg",
    basePriceCents: 11000,
    maxUnits: 12,
    claimedUnits: 9,
    status: "OPEN",
    expiresAt: "2026-12-04T20:00:00.000Z",
    tiers: [
      { id: "f1", minUnits: 1, priceCents: 11000 },
      { id: "f2", minUnits: 5, priceCents: 9600 },
      { id: "f3", minUnits: 10, priceCents: 8400 },
    ],
  }),
  makePool({
    id: "pool-inshaat-mouneh",
    slug: "inshaat-olive-oil-mouneh-16kg",
    title: "تنكة زيت زيتون بكر عصر أول (16 كغ صافٍ) — موسم جديد",
    description:
      "مفحوص الحموضة (< 0.8%) مباشرة من معاصر ريف إدلب وحماة الموثّقة بسعر المعصرة للحي.",
    category: "GROCERIES",
    unitLabel: "تنكة 16 كغ",
    city: "حمص",
    neighborhood: "حي الإنشاءات",
    pickupPoint: "حي الإنشاءات — شارع البرازيل مقابل سنترال الإنشاءات",
    supplierId: "sup-baraka",
    supplierName: "معاصر البركة للمونة الغذائية",
    supplierVerified: true,
    imageUrl: "/images/pools/mouneh-olive.jpg",
    basePriceCents: 7200,
    maxUnits: 15,
    claimedUnits: 12,
    status: "OPEN",
    expiresAt: "2026-12-06T16:00:00.000Z",
    tiers: [
      { id: "m1", minUnits: 1, priceCents: 7200 },
      { id: "m2", minUnits: 6, priceCents: 6300 },
      { id: "m3", minUnits: 12, priceCents: 5400 },
    ],
  }),
  makePool({
    id: "pool-latakia-uni",
    slug: "tishreen-engineering-kit",
    title: "حقيبة الرسم الهندسي والقرطاسية الجامعية الكاملة",
    description:
      "مجمّعة لطلاب كليات الهندسة والعمارة بسعر مستودع الجملة مع تسليم أمام البوابة الرئيسية.",
    category: "UNIVERSITY",
    unitLabel: "حقيبة طالب كاملة",
    city: "اللاذقية",
    neighborhood: "المشروع السابع",
    pickupPoint: "المشروع السابع — مكتبة المنارة المعتمدة",
    supplierId: "sup-qalam",
    supplierName: "دار القلم للتجهيزات الجامعية",
    supplierVerified: true,
    imageUrl: "/images/pools/university-kit.jpg",
    basePriceCents: 3800,
    maxUnits: 20,
    claimedUnits: 11,
    status: "OPEN",
    expiresAt: "2026-12-07T15:00:00.000Z",
    tiers: [
      { id: "u1", minUnits: 1, priceCents: 3800 },
      { id: "u2", minUnits: 8, priceCents: 3100 },
      { id: "u3", minUnits: 15, priceCents: 2600 },
    ],
  }),
];
