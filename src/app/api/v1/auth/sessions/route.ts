import { handleLogin, handleLogout } from "@/features/auth/server/controller";

export const POST = handleLogin;
export const DELETE = handleLogout;
