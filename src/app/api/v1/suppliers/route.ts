import {
  handleListPublicSuppliers,
  handleRegisterSupplier,
} from "@/features/suppliers/server/controller";

export const dynamic = "force-dynamic";

export const GET = handleListPublicSuppliers;
export const POST = handleRegisterSupplier;
