import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySession, SESSION_COOKIE } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySession(token) : null;
  const isLoggedIn = !!session;

  // Jika mencoba mengakses halaman login tapi sudah masuk
  if (pathname === "/login") {
    if (isLoggedIn) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  // Lindungi rute utama dashboard (satu pintu masuk)
  if (!isLoggedIn) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

// Middleware hanya berlaku untuk halaman login & dashboard utama (satu pintu masuk)
export const config = {
  matcher: ["/", "/login"]
};

export { proxy as middleware };
