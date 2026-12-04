import {
  handleCreateService,
  handleListServices,
} from "@/features/suppliers/server/controller";

export const GET = handleListServices;
export const POST = handleCreateService;
