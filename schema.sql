-- NOVA KEY MANAGER — Supabase SQL setup
create extension if not exists pgcrypto;

create table if not exists public.license_keys (
  id uuid primary key default gen_random_uuid(),
  key_hash text not null unique,
  key_prefix text not null default 'NOVA',
  key_last4 text not null,
  label text,
  status text not null default 'active' check (status in ('active','revoked')),
  duration_days integer not null check (duration_days in (0,1,7,30,90,365)),
  created_by uuid,
  created_at timestamptz not null default now(),
  activated_at timestamptz,
  expires_at timestamptz,
  device_hash text
);

-- No direct browser access. All DB operations go through server-side service role.
alter table public.license_keys enable row level security;
revoke all on public.license_keys from anon, authenticated;

create or replace function public.activate_license(p_key_hash text, p_device_hash text)
returns table(valid boolean, message text, expires_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  item public.license_keys%rowtype;
  expiry timestamptz;
begin
  select * into item from public.license_keys
    where key_hash = p_key_hash for update;

  if not found then
    return query select false, 'KEY không tồn tại.'::text, null::timestamptz;
    return;
  end if;

  if item.status <> 'active' then
    return query select false, 'KEY đã bị khóa hoặc thu hồi.'::text, item.expires_at;
    return;
  end if;

  if item.device_hash is not null and item.device_hash <> p_device_hash then
    return query select false, 'KEY đã được liên kết với thiết bị khác.'::text, item.expires_at;
    return;
  end if;

  if item.activated_at is null then
    if item.duration_days = 0 then
      expiry := null;
    else
      expiry := now() + make_interval(days => item.duration_days);
    end if;
    update public.license_keys
      set device_hash = p_device_hash, activated_at = now(), expires_at = expiry
      where id = item.id;
    return query select true, 'Kích hoạt thành công.'::text, expiry;
    return;
  end if;

  if item.expires_at is not null and item.expires_at <= now() then
    return query select false, 'KEY đã hết hạn.'::text, item.expires_at;
    return;
  end if;

  return query select true, 'KEY hợp lệ.'::text, item.expires_at;
end;
$$;

revoke all on function public.activate_license(text,text) from public, anon, authenticated;
grant execute on function public.activate_license(text,text) to service_role;
