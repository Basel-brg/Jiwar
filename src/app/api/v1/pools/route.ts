import {
  handleCreatePool,
  handleListPools,
} from "@/features/pools/server/controller";

export const dynamic = "force-dynamic";

export const GET = handleListPools;
export const POST = handleCreatePool;
