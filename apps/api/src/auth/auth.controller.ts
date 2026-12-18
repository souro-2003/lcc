import { Body, Controller, HttpCode, Post, UnauthorizedException } from "@nestjs/common";
import { createHash, timingSafeEqual } from "crypto";
import { createToken } from "./token";

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

@Controller("auth")
export class AuthController {
  @Post("login")
  @HttpCode(200)
  async login(@Body() body: { email?: string; password?: string }) {
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    const adminEmail = (process.env.ADMIN_EMAIL ?? "").toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD ?? "";
    const ok =
      !!process.env.AUTH_SECRET && !!adminEmail && !!adminPassword && same(email, adminEmail) && same(password, adminPassword);
    if (!ok) {
      await new Promise((r) => setTimeout(r, 800));
      throw new UnauthorizedException("Wrong email or password");
    }
    return { token: await createToken(email) };
  }
}
