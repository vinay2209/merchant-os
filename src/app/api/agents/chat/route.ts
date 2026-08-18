import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireOrgId } from "@/lib/org";
import { routeMessage } from "@/lib/agents/router";
import type { AgentContext } from "@/lib/agents/types";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  let orgId: string;
  try {
    orgId = await requireOrgId(supabase);
  } catch {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const message: string = body?.message;
  const context: AgentContext = body?.context || {};

  if (!message || typeof message !== "string") {
    return NextResponse.json({ error: "Missing message" }, { status: 400 });
  }

  try {
    const result = await routeMessage(supabase, orgId, user.id, message, context);
    return NextResponse.json(result);
  } catch (err) {
    const messageText = err instanceof Error ? err.message : "Agent failed to respond";
    return NextResponse.json({ error: messageText }, { status: 500 });
  }
}
