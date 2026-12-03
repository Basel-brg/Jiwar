import { clearSessionCookie } from "@/lib/auth";

export async function POST(): Promise<Response> {
  await clearSessionCookie();
  return new Response(null, { status: 204 });
}
