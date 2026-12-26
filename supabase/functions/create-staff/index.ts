// Създаване на служебен акаунт (офис, дизайнер, техник) – само от администратор
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const STAFF = ['office_manager', 'designer', 'technician'];

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'method' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const auth = req.headers.get('Authorization') ?? '';
  // Клиент с правата на извикващия – базата сама проверява дали е администратор
  const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } }, auth: { persistSession: false }
  });
  const { error: denied } = await caller.rpc('admin_list_users');
  if (denied) return reply(403, { error: 'forbidden' });

  const input = await req.json().catch(() => null);
  const email = String(input?.email ?? '').trim().toLowerCase();
  const password = String(input?.password ?? '');
  const role = String(input?.role ?? '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 100
    || password.length < 10 || password.length > 72 || !STAFF.includes(role)) {
    return reply(400, { error: 'invalid' });
  }

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) return reply(error.code === 'email_exists' ? 409 : 400, { error: error.code ?? 'create' });

  const { error: roleError } = await caller.rpc('admin_set_role', { p_user: data.user.id, p_role: role });
  if (roleError) {
    await admin.auth.admin.deleteUser(data.user.id);
    return reply(500, { error: 'role' });
  }
  return reply(200, { id: data.user.id });
});
