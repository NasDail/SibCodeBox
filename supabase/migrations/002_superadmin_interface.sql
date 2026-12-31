-- СИБКОДБОКС: главный администратор и удалённая тема киоска
-- Сначала создайте пользователя в Supabase Auth, затем назначьте ему роль через SQL из README.
alter table public.admins drop constraint if exists admins_role_check;
alter table public.admins add constraint admins_role_check check (role in ('teacher','developer','superadmin'));
alter table public.admins add column if not exists username text;
create unique index if not exists admins_username_lower_uq on public.admins (lower(username)) where username is not null;

insert into public.config(key,value) values
 ('maintenance_reason',''),
 ('kiosk_theme', '{"accent":"#16d9f2","accent2":"#31e79a","background":"#050914","logo":"S+","title":"СИБКОДБОКС","subtitle":"АРКАДНЫЙ ИГРОВОЙ АВТОМАТ","hint":"Отсканируйте QR-код для доступа","backgroundImage":""}' )
on conflict (key) do nothing;

drop policy if exists scbb_config_safe_read on public.config;
create policy scbb_config_safe_read on public.config for select to anon, authenticated using (
  key in ('games_json','maintenance_mode','maintenance_message','maintenance_reason','catalog_sync_version','kiosk_theme')
);
revoke all on public.admins from anon, authenticated;
grant select on public.admins to authenticated;
