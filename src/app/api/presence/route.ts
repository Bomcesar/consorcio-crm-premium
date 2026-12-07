import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user?.id) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json();
    const status = body?.status as "online" | "offline";

    if (!status || !["online", "offline"].includes(status)) {
      return NextResponse.json({ error: "Status inválido." }, { status: 400 });
    }

    const now = new Date().toISOString();

    const { error: upsertError } = await supabase
      .from("usuario_status")
      .upsert(
        { usuario_id: user.id, status, last_seen: now, updated_at: now },
        { onConflict: "usuario_id" },
      );

    if (upsertError) {
      console.error("Erro ao atualizar status:", JSON.stringify(upsertError, null, 2));
      return NextResponse.json({ error: "Não foi possível atualizar o status.", details: upsertError }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro no endpoint de presença:", JSON.stringify(error, null, 2));
    return NextResponse.json({ error: "Erro interno.", details: String(error) }, { status: 500 });
  }
}
