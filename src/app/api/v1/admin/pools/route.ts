import {
  handleCreatePool,
  handleListPools,
} from "@/features/admin/server/controller";

export const GET = handleListPools;
export const POST = handleCreatePool;
