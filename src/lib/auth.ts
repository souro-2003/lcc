import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, verifyToken } from "./token";

// Call at the top of every admin page and admin action.
export async function requireAdmin() {
  const jar = await cookies();
  const payload = await verifyToken(jar.get(COOKIE)?.value);
  if (!payload) redirect("/admin/login");
  return payload;
}
