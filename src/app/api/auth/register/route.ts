import { NextRequest, NextResponse } from "next/server";
import { supabaseMaster } from "@/lib/supabase";
import { hashPassword } from "@/lib/passwords";
import { signSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body?.name || "").trim();
    const password = String(body?.password || "");

    if (name.length < 3) {
      return NextResponse.json({ error: "Nama minimal 3 karakter." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password minimal 6 karakter." }, { status: 400 });
    }

    const { data: existing, error: findError } = await supabaseMaster
      .from("AdminUser")
      .select("id")
      .ilike("name", name)
      .maybeSingle();

    if (findError && findError.code !== "PGRST116") {
      return NextResponse.json(
        {
          error:
            "Tabel akun belum siap. Pastikan migration supabase/migrations/002_admin_users.sql sudah dijalankan."
        },
        { status: 500 }
      );
    }
    if (existing) {
      return NextResponse.json({ error: "Nama akun sudah dipakai, pilih nama lain." }, { status: 409 });
    }

    const password_hash = await hashPassword(password);
    const { data: created, error: insertError } = await supabaseMaster
      .from("AdminUser")
      .insert([{ name, password_hash }])
      .select("id, name")
      .single();

    if (insertError || !created) {
      return NextResponse.json(
        { error: insertError?.message || "Gagal membuat akun." },
        { status: 500 }
      );
    }

    const token = await signSession({ sub: created.id, name: created.name });
    const res = NextResponse.json({ ok: true, name: created.name });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return res;
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Terjadi kesalahan." }, { status: 500 });
  }
}
