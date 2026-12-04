import {
  handleGetAccount,
  handleUpdateProfile,
} from "@/features/account/server/controller";

export const dynamic = "force-dynamic";

export const GET = handleGetAccount;
export const PATCH = handleUpdateProfile;
