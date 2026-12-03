import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { base64DecodedBytes, parseDataUrl, registerSupplierSchema } from "@/modules/supplier/schemas";

export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "طلب غير صالح" }, { status: 400 });
  }

  const parsed = registerSupplierSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "تحقق من الحقول المدخلة", fieldErrors: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }
  const data = parsed.data;

  // Server-computed sizes: never trust the client-sent fileSizeBytes.
  const documents = data.documents.map((doc) => {
    const payload = parseDataUrl(doc.fileDataUrl);
    return {
      docType: doc.docType,
      title: doc.title,
      fileDataUrl: doc.fileDataUrl,
      mimeType: doc.mimeType,
      fileSizeBytes: payload === null ? doc.fileSizeBytes : base64DecodedBytes(payload.base64),
    };
  });

  try {
    const existing = await prisma.accountUser.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existing !== null) {
      return Response.json({ error: "EMAIL_TAKEN", fieldErrors: { email: ["هذا البريد مسجّل مسبقاً"] } }, { status: 409 });
    }

    const passwordHash = await hashPassword(data.password);

    const userId = await prisma.$transaction(async (tx) => {
      const user = await tx.accountUser.create({
        data: { email: data.email, passwordHash, role: "SUPPLIER" },
        select: { id: true },
      });
      await tx.supplier.create({
        data: {
          userId: user.id,
          companyName: data.companyName,
          contactName: data.contactName,
          phone: data.phone,
          citiesCovered: data.citiesCovered,
          bio: data.bio,
          verificationStatus: "PENDING",
          documents: { create: documents },
        },
        select: { id: true },
      });
      return user.id;
    });

    await setSessionCookie(userId);
    return Response.json({ redirectTo: "/supplier" }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ error: "EMAIL_TAKEN", fieldErrors: { email: ["هذا البريد مسجّل مسبقاً"] } }, { status: 409 });
    }
    return Response.json({ error: "تعذّر إنشاء الحساب حالياً، حاول مجدداً" }, { status: 500 });
  }
}
