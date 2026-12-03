/**
 * Jiwar demo seed — authentic Syrian context, integer cents everywhere.
 * Runs with `tsx` OUTSIDE Next.js: no server-only imports, own PrismaClient.
 * Idempotent: wipes only seeded tables (FK-safe order) inside one transaction, then inserts.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import argon2 from "argon2";
import {
  LegalDocumentType,
  PoolCategory,
  PoolStatus,
  PrismaClient,
  SupplierVerificationStatus,
  UserRole,
} from "@prisma/client";
import { z } from "zod";
import { normalizeArabicLocation } from "../src/lib/location";
import { generatePickupCode } from "../src/lib/pickup-code";

// ───────────────────────── Environment & safety ─────────────────────────

const envPath = resolve(process.cwd(), ".env");
if (existsSync(envPath)) {
  try {
    process.loadEnvFile(envPath);
  } catch {
    // Fall back to the already-exported process environment.
  }
}

const seedEnvSchema = z
  .object({
    ADMIN_SEED_EMAIL: z.string().trim().email(),
    ADMIN_SEED_PASSWORD: z.string().min(8),
    SUPPLIER_SEED_PASSWORD: z.string().min(8).default("Jiwar_Supplier2026!"),
  })
  .strip();

const parsedEnv = seedEnvSchema.safeParse(process.env);
if (!parsedEnv.success) {
  const fields = parsedEnv.error.issues.map((issue) => issue.path.join(".")).join(", ");
  console.error(
    `[seed] Missing or invalid environment variables: ${fields}. ` +
      "Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD (see .env.example)."
  );
  process.exit(1);
}
const env = parsedEnv.data;

if (process.env.NODE_ENV === "production" && process.env.ALLOW_PROD_SEED !== "1") {
  console.error(
    "[seed] Refusing to run with NODE_ENV=production. Set ALLOW_PROD_SEED=1 to override explicitly."
  );
  process.exit(1);
}

// ───────────────────────── Helpers ─────────────────────────

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;
const NOW = Date.now();

function hoursFromNow(hours: number): Date {
  return new Date(NOW + hours * HOUR_MS);
}

/** Builds a minimal, valid single-page PDF (ASCII only) with a title line. */
function buildPdfDataUrl(title: string): { url: string; size: number } {
  const stream = `BT /F1 20 Tf 60 740 Td (${title}) Tj ET\nBT /F1 11 Tf 60 710 Td (Jiwar demo document - sample file for KYC review) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let body = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((obj, index) => {
    offsets.push(Buffer.byteLength(body, "latin1"));
    body += `${index + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xrefStart = Buffer.byteLength(body, "latin1");
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    body += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  const buffer = Buffer.from(body, "latin1");
  return {
    url: `data:application/pdf;base64,${buffer.toString("base64")}`,
    size: buffer.byteLength,
  };
}

interface TierSeed {
  readonly minUnits: number;
  readonly priceCents: number;
}

function assertTiers(label: string, basePriceCents: number, tiers: readonly TierSeed[]): void {
  let previous: TierSeed | null = null;
  for (const tier of tiers) {
    if (tier.priceCents >= basePriceCents) {
      throw new Error(`[seed] ${label}: tier price must be below base price`);
    }
    if (previous !== null) {
      if (tier.minUnits <= previous.minUnits || tier.priceCents >= previous.priceCents) {
        throw new Error(`[seed] ${label}: tiers must have increasing minUnits and decreasing price`);
      }
    }
    previous = tier;
  }
}

// ───────────────────────── Seed definitions ─────────────────────────

interface SupplierSeed {
  readonly key: string;
  readonly email: string;
  readonly companyName: string;
  readonly contactName: string;
  readonly phone: string;
  readonly citiesCovered: readonly string[];
  readonly bio: string;
  readonly status: SupplierVerificationStatus;
  readonly rejectionReason?: string;
  readonly docs: readonly { type: LegalDocumentType; title: string; pdfTitle: string }[];
}

const SUPPLIERS: readonly SupplierSeed[] = [
  {
    key: "solar",
    email: "solar@suppliers.jiwar.sy",
    companyName: "شمس الشهباء لأنظمة الطاقة",
    contactName: "محمد خير حلبية",
    phone: "0944120456",
    citiesCovered: ["حلب"],
    bio: "وكيل معتمد لبطاريات الطاقة الشمسية والألواح منذ عام 2014، مع فحص فولتاج وكفالة فعلية عند نقطة التسليم داخل الأحياء.",
    status: SupplierVerificationStatus.APPROVED,
    docs: [
      { type: LegalDocumentType.COMMERCIAL_REGISTRY, title: "السجل التجاري — حلب", pdfTitle: "Commercial Registry - Aleppo" },
      { type: LegalDocumentType.OPERATING_LICENSE, title: "ترخيص مزاولة نشاط الطاقة المتجددة", pdfTitle: "Operating License - Renewable Energy" },
    ],
  },
  {
    key: "fuel",
    email: "fuel@suppliers.jiwar.sy",
    companyName: "مؤسسة الفيحاء للمحروقات",
    contactName: "سامر عبد القادر الخطيب",
    phone: "0933781204",
    citiesCovered: ["دمشق", "ريف دمشق"],
    bio: "توريد مازوت التدفئة بصهاريج موثّقة بعدّاد رقمي مختوم وتسليم مباشر لحارات دمشق بأسعار الجملة.",
    status: SupplierVerificationStatus.APPROVED,
    docs: [
      { type: LegalDocumentType.COMMERCIAL_REGISTRY, title: "السجل التجاري — دمشق", pdfTitle: "Commercial Registry - Damascus" },
      { type: LegalDocumentType.OPERATING_LICENSE, title: "ترخيص بيع وتوزيع المشتقات النفطية", pdfTitle: "Operating License - Fuel Distribution" },
    ],
  },
  {
    key: "mouneh",
    email: "mouneh@suppliers.jiwar.sy",
    companyName: "مونة الديار",
    contactName: "أم كلثوم الحمصي",
    phone: "0955660918",
    citiesCovered: ["حمص", "حماة"],
    bio: "مونة بلدية مباشرة من المعاصر والمزارعين: زيت زيتون بكر عصر أول، زيتون ومكدوس، مفحوصة الحموضة قبل التسليم.",
    status: SupplierVerificationStatus.APPROVED,
    docs: [
      { type: LegalDocumentType.COMMERCIAL_REGISTRY, title: "السجل التجاري — حمص", pdfTitle: "Commercial Registry - Homs" },
      { type: LegalDocumentType.OPERATING_LICENSE, title: "ترخيص تجارة المواد الغذائية", pdfTitle: "Operating License - Food Trade" },
    ],
  },
  {
    key: "books",
    email: "books@suppliers.jiwar.sy",
    companyName: "مكتبة الجامعة",
    contactName: "رنا الشيخ علي",
    phone: "0988334712",
    citiesCovered: ["دمشق"],
    bio: "تجهيزات الطلاب الجامعيين من أدوات رسم هندسي وقرطاسية ومراجع بسعر المستودع، بالقرب من كليات جامعة دمشق.",
    status: SupplierVerificationStatus.APPROVED,
    docs: [
      { type: LegalDocumentType.COMMERCIAL_REGISTRY, title: "السجل التجاري — دمشق", pdfTitle: "Commercial Registry - Damascus" },
      { type: LegalDocumentType.OPERATING_LICENSE, title: "ترخيص مكتبة وقرطاسية", pdfTitle: "Operating License - Bookstore" },
    ],
  },
  {
    key: "pending",
    email: "barada@suppliers.jiwar.sy",
    companyName: "مؤسسة بردى للتوريدات الغذائية",
    contactName: "ياسر دهمان",
    phone: "0966540231",
    citiesCovered: ["دمشق", "ريف دمشق"],
    bio: "توريد أرزّ وسكر وزيوت وبقوليات بالجملة للأحياء السكنية، وتقدّمنا بطلب انضمام وننتظر مراجعة الأوراق.",
    status: SupplierVerificationStatus.PENDING,
    docs: [
      { type: LegalDocumentType.COMMERCIAL_REGISTRY, title: "السجل التجاري — دمشق", pdfTitle: "Commercial Registry - Damascus" },
      { type: LegalDocumentType.OPERATING_LICENSE, title: "ترخيص تجارة المواد الغذائية بالجملة", pdfTitle: "Operating License - Wholesale Food" },
    ],
  },
  {
    key: "rejected",
    email: "jazira@suppliers.jiwar.sy",
    companyName: "مخازن الجزيرة للتجهيزات",
    contactName: "حسن العلي",
    phone: "0999205567",
    citiesCovered: ["حلب"],
    bio: "بيع بطاريات وأجهزة كهربائية مستعملة ومجدّدة بالجملة.",
    status: SupplierVerificationStatus.REJECTED,
    rejectionReason:
      "السجل التجاري منتهي الصلاحية وصورة ترخيص المزاولة غير واضحة. يرجى رفع نسخ سارية وواضحة وإعادة التقديم.",
    docs: [
      { type: LegalDocumentType.COMMERCIAL_REGISTRY, title: "السجل التجاري (منتهي الصلاحية)", pdfTitle: "Commercial Registry - Expired" },
    ],
  },
];

interface ServiceSeed {
  readonly key: string;
  readonly supplierKey: string;
  readonly title: string;
  readonly description: string;
  readonly category: PoolCategory;
  readonly unitLabel: string;
  readonly imageUrl: string;
  readonly basePriceCents: number;
  readonly maxUnits: number;
  readonly tiers: readonly TierSeed[];
}

const SERVICES: readonly ServiceSeed[] = [
  {
    key: "battery",
    supplierKey: "solar",
    title: "بطارية طاقة شمسية أنبوبية 200Ah كفالة سنتين",
    description:
      "توريد مباشر من مستودع الوكيل المعتمد مع فحص فولتاج عند نقطة التسليم داخل الحي وكفالة فعلية لمدة سنتين.",
    category: PoolCategory.SOLAR,
    unitLabel: "بطارية 200Ah",
    imageUrl: "/images/pools/solar-battery.jpg",
    basePriceCents: 10500,
    maxUnits: 10,
    tiers: [
      { minUnits: 1, priceCents: 9500 },
      { minUnits: 4, priceCents: 8200 },
      { minUnits: 8, priceCents: 7000 },
    ],
  },
  {
    key: "panel",
    supplierKey: "solar",
    title: "لوح شمسي أحادي البلورة 550 واط مع قاعدة تثبيت",
    description:
      "ألواح بكفاءة عالية وضمان إنتاج 12 سنة، مع قاعدة تثبيت معدنية مجلفنة تناسب أسطح الأبنية.",
    category: PoolCategory.SOLAR,
    unitLabel: "لوح 550 واط",
    imageUrl: "/images/pools/solar-battery.jpg",
    basePriceCents: 21000,
    maxUnits: 12,
    tiers: [
      { minUnits: 1, priceCents: 19500 },
      { minUnits: 4, priceCents: 17800 },
      { minUnits: 9, priceCents: 16200 },
    ],
  },
  {
    key: "diesel",
    supplierKey: "fuel",
    title: "حصة مازوت تدفئة نقي (برميل 200 لتر) مع تعبئة بالحي",
    description:
      "صهريج موثّق بعدّاد رقمي مختوم يصل مباشرة إلى الحي لتوفير أجور النقل الفردي، مع فاتورة نظامية لكل حصة.",
    category: PoolCategory.FUEL,
    unitLabel: "حصة 200 لتر",
    imageUrl: "/images/pools/heating-fuel.jpg",
    basePriceCents: 12000,
    maxUnits: 12,
    tiers: [
      { minUnits: 1, priceCents: 11000 },
      { minUnits: 5, priceCents: 9600 },
      { minUnits: 10, priceCents: 8400 },
    ],
  },
  {
    key: "olive",
    supplierKey: "mouneh",
    title: "تنكة زيت زيتون بكر عصر أول (16 كغ صافٍ) — موسم جديد",
    description:
      "مفحوص الحموضة (أقل من 0.8%) مباشرة من معاصر ريف إدلب وحماة الموثّقة بسعر المعصرة للحي.",
    category: PoolCategory.GROCERIES,
    unitLabel: "تنكة 16 كغ",
    imageUrl: "/images/pools/mouneh-olive.jpg",
    basePriceCents: 8000,
    maxUnits: 15,
    tiers: [
      { minUnits: 1, priceCents: 7200 },
      { minUnits: 6, priceCents: 6300 },
      { minUnits: 12, priceCents: 5400 },
    ],
  },
  {
    key: "kit",
    supplierKey: "books",
    title: "حقيبة الرسم الهندسي والقرطاسية الجامعية الكاملة",
    description:
      "مجمّعة لطلاب كليات الهندسة والعمارة بسعر مستودع الجملة، تشمل أدوات الرسم والمسطرة T وأوراق الكانسون.",
    category: PoolCategory.UNIVERSITY,
    unitLabel: "حقيبة طالب كاملة",
    imageUrl: "/images/pools/university-kit.jpg",
    basePriceCents: 4200,
    maxUnits: 20,
    tiers: [
      { minUnits: 1, priceCents: 3800 },
      { minUnits: 8, priceCents: 3100 },
      { minUnits: 15, priceCents: 2600 },
    ],
  },
];

interface ParticipantSeed {
  readonly name: string;
  readonly units: number;
  readonly pickedUp?: boolean;
}

interface LogSeed {
  readonly from: PoolStatus | null;
  readonly to: PoolStatus;
  readonly note: string;
  readonly actorRole: "SYSTEM" | "SUPPLIER" | "ADMIN";
  /** Hours relative to now (negative = in the past). */
  readonly atHours: number;
}

interface PoolSeed {
  readonly slug: string;
  readonly serviceKey: string;
  readonly title: string;
  readonly description: string;
  readonly city: string;
  readonly neighborhood: string;
  readonly pickupPoint: string;
  readonly pickupWindow: string;
  readonly maxUnits: number;
  readonly status: PoolStatus;
  readonly createdAtHours: number;
  readonly expiresAtHours: number;
  readonly participants: readonly ParticipantSeed[];
  readonly logs: readonly LogSeed[];
}

const POOLS: readonly PoolSeed[] = [
  {
    slug: "shahba-lithium-solar-200ah",
    serviceKey: "battery",
    title: "بطارية طاقة شمسية 200Ah لحي الشهباء — كفالة سنتين",
    description:
      "جمعية جيران حي الشهباء لشراء بطاريات 200Ah بسعر الجملة، مع فحص فولتاج أمام الجميع عند الاستلام.",
    city: "حلب",
    neighborhood: "حي الشهباء",
    pickupPoint: "أمام جامع الروضة — الشهباء",
    pickupWindow: "السبت ٤–٧ مساءً",
    maxUnits: 10,
    status: PoolStatus.OPEN,
    createdAtHours: -52,
    expiresAtHours: 20,
    participants: [
      { name: "عبد الرحمن القدّور", units: 2 },
      { name: "فاطمة الحلبي", units: 1 },
      { name: "أحمد نجار", units: 3 },
      { name: "هدى المصري", units: 1 },
      { name: "خالد الشامي", units: 2 },
    ],
    logs: [
      { from: null, to: PoolStatus.OPEN, note: "فتح الجيران الجمعية في حي الشهباء وبدأ استقبال الحصص.", actorRole: "SYSTEM", atHours: -52 },
    ],
  },
  {
    slug: "mezzeh-heating-fuel-200l",
    serviceKey: "diesel",
    title: "مازوت تدفئة لحي المزة — حصة 200 لتر",
    description:
      "صهريج واحد يصل إلى المزة فيلات غربية ويوزّع الحصص على الجيران، لتوفير أجور النقل الفردي.",
    city: "دمشق",
    neighborhood: "المزة",
    pickupPoint: "المزة فيلات غربية — جانب فرن السلام",
    pickupWindow: "الجمعة ٣–٦ مساءً",
    maxUnits: 12,
    status: PoolStatus.OPEN,
    createdAtHours: -3,
    expiresAtHours: 69,
    participants: [
      { name: "ليلى الدالاتي", units: 1 },
      { name: "غسان قطّان", units: 1 },
    ],
    logs: [
      { from: null, to: PoolStatus.OPEN, note: "فُتحت الجمعية قبل ساعات في المزة وما زالت في بدايتها.", actorRole: "SYSTEM", atHours: -3 },
    ],
  },
  {
    slug: "inshaat-olive-oil-mouneh-16kg",
    serviceKey: "olive",
    title: "تنكة زيت زيتون بكر لحي الإنشاءات — موسم جديد",
    description:
      "مونة العام لجيران الإنشاءات بسعر المعصرة، مع فحص الحموضة قبل تسليم كل تنكة.",
    city: "حمص",
    neighborhood: "حي الإنشاءات",
    pickupPoint: "حي الإنشاءات — شارع البرازيل مقابل سنترال الإنشاءات",
    pickupWindow: "الأحد ٢–٥ عصراً",
    maxUnits: 15,
    status: PoolStatus.OPEN,
    createdAtHours: -30,
    expiresAtHours: 42,
    participants: [
      { name: "سلمى الأتاسي", units: 2 },
      { name: "عمر دباغ", units: 1 },
      { name: "نادين الزعبي", units: 1 },
      { name: "يوسف الحموي", units: 3 },
    ],
    logs: [
      { from: null, to: PoolStatus.OPEN, note: "بدأ جيران الإنشاءات تجميع حصص زيت الزيتون.", actorRole: "SYSTEM", atHours: -30 },
    ],
  },
  {
    slug: "mukambo-solar-panel-550w",
    serviceKey: "panel",
    title: "ألواح شمسية 550 واط لحي الموكامبو",
    description:
      "جمعية جيران الموكامبو للألواح الشمسية مع قواعد التثبيت، اكتمل عددها وبانتظار تجهيز المورّد.",
    city: "حلب",
    neighborhood: "الموكامبو",
    pickupPoint: "الموكامبو — أمام مدرسة الفرنسيسكان",
    pickupWindow: "الأربعاء ٤–٧ مساءً",
    maxUnits: 12,
    status: PoolStatus.LOCKED,
    createdAtHours: -120,
    expiresAtHours: -24,
    participants: [
      { name: "جورج صائغ", units: 3 },
      { name: "منى الكيالي", units: 2 },
      { name: "بشار قره بيت", units: 1 },
      { name: "ريما أرمنازي", units: 4 },
      { name: "طارق ميرو", units: 2 },
    ],
    logs: [
      { from: null, to: PoolStatus.OPEN, note: "فتح الجيران الجمعية في الموكامبو.", actorRole: "SYSTEM", atHours: -120 },
      { from: PoolStatus.OPEN, to: PoolStatus.LOCKED, note: "اكتمل العدد المطلوب فأُغلقت الجمعية تلقائياً.", actorRole: "SYSTEM", atHours: -30 },
    ],
  },
  {
    slug: "maliki-engineering-kit",
    serviceKey: "kit",
    title: "حقائب الرسم الهندسي لطلاب المالكي وكلية العمارة",
    description:
      "حقائب الرسم والقرطاسية مجمّعة لطلاب العمارة والهندسة المدنية، شُحنت من المستودع ويجري توزيعها.",
    city: "دمشق",
    neighborhood: "المالكي",
    pickupPoint: "المالكي — مكتبة الجامعة، فرع شارع عدنان المالكي",
    pickupWindow: "الثلاثاء ١٠ صباحاً–٢ ظهراً",
    maxUnits: 20,
    status: PoolStatus.SHIPPING,
    createdAtHours: -170,
    expiresAtHours: -72,
    participants: [
      { name: "رهف الأحمد", units: 5, pickedUp: true },
      { name: "كرم سليمان", units: 3 },
      { name: "دانية حداد", units: 2, pickedUp: true },
      { name: "وسام العمر", units: 4 },
      { name: "تالا مرعي", units: 1 },
      { name: "إياد بركات", units: 2 },
      { name: "لينا خوري", units: 3 },
    ],
    logs: [
      { from: null, to: PoolStatus.OPEN, note: "فتح طلاب المالكي جمعية الحقائب الجامعية.", actorRole: "SYSTEM", atHours: -170 },
      { from: PoolStatus.OPEN, to: PoolStatus.LOCKED, note: "اكتمل عدد الحقائب (20) وأُغلقت الجمعية تلقائياً.", actorRole: "SYSTEM", atHours: -100 },
      { from: PoolStatus.LOCKED, to: PoolStatus.SHIPPING, note: "جُهّزت الطلبية وخرجت من مستودع المورّد باتجاه نقطة الاستلام.", actorRole: "SUPPLIER", atHours: -20 },
    ],
  },
  {
    slug: "waer-olive-oil-mouneh-16kg",
    serviceKey: "olive",
    title: "تنكة زيت زيتون لحي الوعر — موسم الخريف",
    description:
      "جمعية جيران حي الوعر لشراء تنك الزيت مباشرة من المعصرة، سُلّمت الطلبية بالكامل واستلمها أغلب المشاركين.",
    city: "حمص",
    neighborhood: "حي الوعر",
    pickupPoint: "حي الوعر — ساحة الحي أمام مخبز النور",
    pickupWindow: "السبت ١٠ صباحاً–١ ظهراً",
    maxUnits: 15,
    status: PoolStatus.DELIVERED,
    createdAtHours: -300,
    expiresAtHours: -200,
    participants: [
      { name: "أميرة الشيخ", units: 3, pickedUp: true },
      { name: "مصطفى الخالد", units: 2, pickedUp: true },
      { name: "هالة درويش", units: 4, pickedUp: true },
      { name: "باسل الأسعد", units: 1, pickedUp: true },
      { name: "رشا العبد الله", units: 2, pickedUp: true },
      { name: "زياد الرفاعي", units: 3 },
    ],
    logs: [
      { from: null, to: PoolStatus.OPEN, note: "فتح جيران الوعر جمعية زيت الزيتون.", actorRole: "SYSTEM", atHours: -300 },
      { from: PoolStatus.OPEN, to: PoolStatus.LOCKED, note: "اكتمل العدد (15 تنكة) وأُغلقت الجمعية تلقائياً.", actorRole: "SYSTEM", atHours: -240 },
      { from: PoolStatus.LOCKED, to: PoolStatus.SHIPPING, note: "غادرت الشحنة المعصرة متجهة إلى حمص.", actorRole: "SUPPLIER", atHours: -120 },
      { from: PoolStatus.SHIPPING, to: PoolStatus.DELIVERED, note: "وصلت الشحنة إلى نقطة الاستلام وأكّدت الإدارة التسليم بعد مطابقة الأكواد.", actorRole: "ADMIN", atHours: -96 },
    ],
  },
];

// ───────────────────────── Static invariants (fail fast) ─────────────────────────

for (const service of SERVICES) {
  assertTiers(`service ${service.key}`, service.basePriceCents, service.tiers);
}

for (const pool of POOLS) {
  const sum = pool.participants.reduce((total, p) => total + p.units, 0);
  if (sum > pool.maxUnits) {
    throw new Error(`[seed] pool ${pool.slug}: claimed units exceed capacity`);
  }
  if (pool.status !== PoolStatus.OPEN && sum !== pool.maxUnits) {
    throw new Error(`[seed] pool ${pool.slug}: non-OPEN pools must be exactly full`);
  }
  if (pool.status === PoolStatus.OPEN && sum >= pool.maxUnits) {
    throw new Error(`[seed] pool ${pool.slug}: OPEN pools must have spare capacity`);
  }
  if (pool.status === PoolStatus.OPEN && pool.expiresAtHours <= 0) {
    throw new Error(`[seed] pool ${pool.slug}: OPEN pools must expire in the future`);
  }
}

// ───────────────────────── Main ─────────────────────────

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const adminHash = await argon2.hash(env.ADMIN_SEED_PASSWORD, { type: argon2.argon2id });
  const supplierHashes = new Map<string, string>();
  for (const supplier of SUPPLIERS) {
    supplierHashes.set(
      supplier.key,
      await argon2.hash(env.SUPPLIER_SEED_PASSWORD, { type: argon2.argon2id })
    );
  }

  const usedCodes = new Set<string>();
  function uniqueCode(): string {
    for (let attempt = 0; attempt < 500; attempt += 1) {
      const code = generatePickupCode();
      if (!usedCodes.has(code)) {
        usedCodes.add(code);
        return code;
      }
    }
    throw new Error("[seed] could not generate a unique pickup code");
  }

  let phoneCounter = 0;
  const phonePrefixes = ["0933", "0944", "0955", "0966", "0988", "0999"] as const;
  function nextPhone(): string {
    phoneCounter += 1;
    const prefix = phonePrefixes[phoneCounter % phonePrefixes.length] ?? "0944";
    return `${prefix}${String(100000 + ((phoneCounter * 48271) % 899999)).padStart(6, "0")}`;
  }

  const counts = {
    suppliers: 0,
    documents: 0,
    services: 0,
    pools: 0,
    participations: 0,
    logs: 0,
  };

  await prisma.$transaction(
    async (tx) => {
      // Wipe seeded tables in FK-safe order.
      await tx.poolStatusLog.deleteMany();
      await tx.participation.deleteMany();
      await tx.priceTier.deleteMany();
      await tx.pool.deleteMany();
      await tx.servicePriceTier.deleteMany();
      await tx.supplierService.deleteMany();
      await tx.legalDocument.deleteMany();
      await tx.supplier.deleteMany();
      await tx.accountUser.deleteMany();

      await tx.accountUser.create({
        data: { email: env.ADMIN_SEED_EMAIL.toLowerCase(), passwordHash: adminHash, role: UserRole.ADMIN },
      });

      const supplierIds = new Map<string, string>();
      for (const supplier of SUPPLIERS) {
        const passwordHash = supplierHashes.get(supplier.key);
        if (passwordHash === undefined) {
          throw new Error(`[seed] missing hash for ${supplier.key}`);
        }
        const approved = supplier.status === SupplierVerificationStatus.APPROVED;
        const created = await tx.supplier.create({
          data: {
            user: { create: { email: supplier.email, passwordHash, role: UserRole.SUPPLIER } },
            companyName: supplier.companyName,
            contactName: supplier.contactName,
            phone: supplier.phone,
            citiesCovered: [...supplier.citiesCovered],
            bio: supplier.bio,
            verificationStatus: supplier.status,
            rejectionReason: supplier.rejectionReason ?? null,
            verifiedAt: approved ? hoursFromNow(-24 * 30) : null,
            documents: {
              create: supplier.docs.map((doc) => {
                const pdf = buildPdfDataUrl(doc.pdfTitle);
                return {
                  docType: doc.type,
                  title: doc.title,
                  fileUrl: pdf.url,
                  mimeType: "application/pdf",
                  fileSizeBytes: pdf.size,
                };
              }),
            },
          },
          select: { id: true },
        });
        supplierIds.set(supplier.key, created.id);
        counts.suppliers += 1;
        counts.documents += supplier.docs.length;
      }

      const serviceIds = new Map<string, string>();
      for (const service of SERVICES) {
        const supplierId = supplierIds.get(service.supplierKey);
        if (supplierId === undefined) {
          throw new Error(`[seed] unknown supplier ${service.supplierKey}`);
        }
        const created = await tx.supplierService.create({
          data: {
            supplierId,
            title: service.title,
            description: service.description,
            category: service.category,
            unitLabel: service.unitLabel,
            imageUrl: service.imageUrl,
            basePriceCents: service.basePriceCents,
            maxUnits: service.maxUnits,
            isActive: true,
            tiers: {
              create: service.tiers.map((t) => ({ minUnits: t.minUnits, priceCents: t.priceCents })),
            },
          },
          select: { id: true },
        });
        serviceIds.set(service.key, created.id);
        counts.services += 1;
      }

      for (const pool of POOLS) {
        const service = SERVICES.find((s) => s.key === pool.serviceKey);
        const serviceId = serviceIds.get(pool.serviceKey);
        const supplierId = service === undefined ? undefined : supplierIds.get(service.supplierKey);
        if (service === undefined || serviceId === undefined || supplierId === undefined) {
          throw new Error(`[seed] pool ${pool.slug}: unresolved service/supplier`);
        }

        const claimedUnits = pool.participants.reduce((total, p) => total + p.units, 0);
        const createdAt = hoursFromNow(pool.createdAtHours);
        const lastLogAt = pool.logs.reduce((max, log) => Math.max(max, log.atHours), pool.createdAtHours);
        const { normalizedLocationKey } = normalizeArabicLocation(pool.city, pool.neighborhood);

        // Spread participation times between pool creation and its first closing event.
        const joinWindowEndHours =
          pool.status === PoolStatus.OPEN
            ? -1
            : (pool.logs.find((log) => log.to === PoolStatus.LOCKED)?.atHours ?? lastLogAt);
        const joinSpanMs = Math.max(
          MINUTE_MS,
          (joinWindowEndHours - pool.createdAtHours) * HOUR_MS
        );
        const participantCount = pool.participants.length;

        await tx.pool.create({
          data: {
            slug: pool.slug,
            serviceId,
            supplierId,
            title: pool.title,
            description: pool.description,
            category: service.category,
            unitLabel: service.unitLabel,
            city: pool.city,
            neighborhood: pool.neighborhood,
            normalizedLocationKey,
            pickupPoint: pool.pickupPoint,
            pickupWindow: pool.pickupWindow,
            imageUrl: service.imageUrl,
            basePriceCents: service.basePriceCents,
            maxUnits: pool.maxUnits,
            claimedUnits,
            status: pool.status,
            expiresAt: hoursFromNow(pool.expiresAtHours),
            createdAt,
            tiers: {
              create: service.tiers.map((t) => ({ minUnits: t.minUnits, priceCents: t.priceCents })),
            },
            participations: {
              create: pool.participants.map((participant, index) => {
                const joinedAt = new Date(
                  createdAt.getTime() + Math.floor((joinSpanMs * (index + 1)) / (participantCount + 1))
                );
                const pickedUp = participant.pickedUp === true;
                return {
                  neighborName: participant.name,
                  phone: nextPhone(),
                  units: participant.units,
                  pickupCode: uniqueCode(),
                  isPickedUp: pickedUp,
                  pickedUpAt: pickedUp ? hoursFromNow(-6 - index) : null,
                  createdAt: joinedAt,
                };
              }),
            },
            statusLogs: {
              create: pool.logs.map((log) => ({
                fromStatus: log.from,
                toStatus: log.to,
                note: log.note,
                actorRole: log.actorRole,
                createdAt: hoursFromNow(log.atHours),
              })),
            },
          },
        });
        counts.pools += 1;
        counts.participations += participantCount;
        counts.logs += pool.logs.length;
      }
    },
    { timeout: 120_000, maxWait: 20_000 }
  );

  console.log("[seed] done");
  console.log(`  admin account:   1 (${env.ADMIN_SEED_EMAIL})`);
  console.log(`  suppliers:       ${counts.suppliers} (4 APPROVED, 1 PENDING, 1 REJECTED)`);
  console.log(`  legal documents: ${counts.documents}`);
  console.log(`  services:        ${counts.services}`);
  console.log(`  pools:           ${counts.pools}`);
  console.log(`  participations:  ${counts.participations}`);
  console.log(`  status logs:     ${counts.logs}`);
}

main()
  .catch((error: unknown) => {
    console.error("[seed] failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
