import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, errorResponse, jsonResponse, readJson, serviceClient, stringValue } from "../_shared/common.ts";
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return errorResponse("METHOD_NOT_ALLOWED", 405);
  try {
    const body = await readJson(req);
    const username = stringValue(body.username, 40);
    const password = stringValue(body.password, 256);
    if (!username || !password) return errorResponse("Введите логин и пароль.", 400);
    const adminClient = serviceClient();
    const { data: row, error: rowError } = await adminClient.from("admins").select("id,role,username").eq("username", username).maybeSingle();
    if (rowError || !row || !["teacher", "developer", "superadmin"].includes(row.role)) return errorResponse("Неверный логин или пароль.", 401);
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    if (!url || !anon) return errorResponse("Auth configuration missing.", 500);
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authUser, error: lookupError } = await adminClient.auth.admin.getUserById(row.id);
    if (lookupError || !authUser.user?.email) return errorResponse("Учётная запись не настроена.", 401);
    const { data, error } = await authClient.auth.signInWithPassword({ email: authUser.user.email, password });
    if (error || !data.user || data.user.id !== row.id || !data.session) return errorResponse("Неверный логин или пароль.", 401);
    return jsonResponse({ ok: true, user: { id: data.user.id, email: data.user.email }, role: row.role, session: data.session });
  } catch (error) {
    console.error("admin-login:", error);
    return errorResponse("Не удалось выполнить вход.", 500);
  }
});
