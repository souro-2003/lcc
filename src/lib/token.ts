import { SignJWT, jwtVerify } from "jose";

export const COOKIE = "lcc_admin";

const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "");

export async function createToken(email: string) {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key());
}

export async function verifyToken(token?: string) {
  if (!token || !process.env.AUTH_SECRET) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return payload;
  } catch {
    return null;
  }
}
