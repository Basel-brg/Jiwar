import {
  handleDeletePool,
  handleGetPoolDetail,
  handleUpdatePool,
} from "@/features/admin/server/controller";

export const GET = handleGetPoolDetail;
export const PATCH = handleUpdatePool;
export const DELETE = handleDeletePool;
