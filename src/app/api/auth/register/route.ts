import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { registerSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data registrasi tidak valid." },
        { status: 400 }
      );
    }

    const { fullName, email, phone, password } = parsed.data;
    const adminClient = createAdminClient();

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        phone,
      },
    });

    if (createError) {
      return NextResponse.json(
        { error: createError.message || "Gagal mendaftarkan pengguna." },
        { status: 400 }
      );
    }

    // Ensure profile exists with customer role (never trusts client-supplied role)
    if (created.user) {
      await adminClient.from("profiles").upsert(
        {
          id: created.user.id,
          full_name: fullName,
          email,
          phone,
          role: "customer",
          is_active: true,
        },
        { onConflict: "id" }
      );
    }

    return NextResponse.json(
      {
        message: "Akun berhasil didaftarkan! Silakan login.",
        data: { id: created.user?.id, email },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat registrasi." },
      { status: 500 }
    );
  }
}
