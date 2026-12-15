import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";
import { requireAdmin } from "@/lib/admin-server";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { data, error } = await auth.client.from("license_keys")
    .select("id, label, key_prefix, key_last4, status, duration_days, expires_at, activated_at, device_hash, created_at")
    .order("created_at", { ascending: false }).limit(500);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ keys: data });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => ({}));
  const duration = Number(body.duration_days);
  const label = typeof body.label === "string" ? body.label.trim().slice(0, 80) : "";
  if (![1, 7, 30, 90, 365, 0].includes(duration)) {
    return NextResponse.json({ error: "Thời hạn không hợp lệ." }, { status: 400 });
  }

  const raw = "NOVA-" + randomBytes(3).toString("hex").toUpperCase() + "-" +
    randomBytes(3).toString("hex").toUpperCase() + "-" +
    randomBytes(3).toString("hex").toUpperCase();
  const { data, error } = await auth.client.from("license_keys").insert({
    key_hash: hash(raw), key_prefix: "NOVA", key_last4: raw.slice(-4),
    label: label || null, duration_days: duration, status: "active",
    created_by: auth.user.id
  }).select("id").single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id: data.id, key: raw, message: "Hãy sao chép KEY ngay. Máy chủ chỉ lưu bản băm nên không thể xem lại KEY đầy đủ." });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => ({}));
  if (typeof body.id !== "string" || !["active", "revoked"].includes(body.status)) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }
  const { error } = await auth.client.from("license_keys")
    .update({ status: body.status }).eq("id", body.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Thiếu ID." }, { status: 400 });
  const { error } = await auth.client.from("license_keys").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}