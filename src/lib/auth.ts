import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "mjs_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 hari

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    // Fallback dev secret supaya app tidak crash kalau env belum di-set,
    // tapi WAJIB set JWT_SECRET sendiri di .env.local untuk production.
    console.warn(
      "[auth] JWT_SECRET belum di-set di .env.local — pakai secret default (TIDAK aman untuk production)."
    );
    return new TextEncoder().encode("mjs-dev-only-insecure-secret-please-change");
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  sub: string;
  name: string;
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ name: payload.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.sub !== "string" || typeof payload.name !== "string") {
      return null;
    }
    return { sub: payload.sub, name: payload.name };
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS
};
