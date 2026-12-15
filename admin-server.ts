import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";

export async function requireAdmin(req: NextRequest) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return { error: "Bạn chưa đăng nhập.", status: 401 as const };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return { error: "Máy chủ chưa cấu hình Supabase.", status: 500 as const };

  const adminClient = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { data, error } = await adminClient.auth.getUser(token);
  if (error || !data.user?.email) return { error: "Phiên đăng nhập không hợp lệ.", status: 401 as const };

  const allowed = (process.env.ADMIN_EMAILS || "")
    .split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!allowed.includes(data.user.email.toLowerCase())) {
    return { error: "Tài khoản này không có quyền quản trị.", status: 403 as const };
  }
  return { client: adminClient, user: data.user };
}