import { NextRequest, NextResponse } from "next/server";
import { supabaseMaster } from "@/lib/supabase";
import { verifyPassword } from "@/lib/passwords";
import { signSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body?.name || "").trim();
    const password = String(body?.password || "");

    if (!name || !password) {
      return NextResponse.json({ error: "Nama dan password wajib diisi." }, { status: 400 });
    }

    const { data: user, error } = await supabaseMaster
      .from("AdminUser")
      .select("id, name, password_hash")
      .ilike("name", name)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        {
          error:
            "Tabel akun belum siap. Pastikan migration supabase/migrations/002_admin_users.sql sudah dijalankan."
        },
        { status: 500 }
      );
    }

    if (!user) {
      return NextResponse.json({ error: "Nama akun atau password salah." }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: "Nama akun atau password salah." }, { status: 401 });
    }

    const token = await signSession({ sub: user.id, name: user.name });
    const res = NextResponse.json({ ok: true, name: user.name });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return res;
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Terjadi kesalahan." }, { status: 500 });
  }
}
