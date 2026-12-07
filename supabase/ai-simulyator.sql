-- AI ilə simulyator hazırlamaq: müəllim də, şagird də simulyator hazırlaya bilər, "Təbiət" fənni əlavə olunur.
-- Hazırlanan simulyatoru hamı yalnız admin təsdiqləyəndən sonra görür (status = 'tesdiq'), bu dəyişmir.
-- muellim-simulyatorlari.sql-dən SONRA işə salın: Supabase → SQL Editor → New query → bu faylı yapışdırın → Run.
-- Bir neçə dəfə işə salmaq təhlükəsizdir.

-- 1) "Təbiət" fənni
alter table public.teacher_sims drop constraint if exists teacher_sims_fenn_check;
alter table public.teacher_sims add constraint teacher_sims_fenn_check
  check (fenn in ('fizika', 'kimya', 'biologiya', 'riyaziyyat', 'cografiya', 'informatika', 'tebiet'));

-- 2) Hər daxil olmuş istifadəçi (müəllim və ya şagird) simulyator hazırlaya bilər.
--    Özü "tesdiq" qoya bilməz: paylaşma icazəsini yalnız admin verir (admin_sim_qerar funksiyası).
drop policy if exists "Müəllim simulyator yaradır" on public.teacher_sims;
drop policy if exists "İstifadəçi simulyator yaradır" on public.teacher_sims;
create policy "İstifadəçi simulyator yaradır" on public.teacher_sims
  for insert with check (auth.uid() is not null and auth.uid() = owner and status in ('qaralama', 'gozleyir'));

drop policy if exists "Müəllim öz simulyatorunu redaktə edir" on public.teacher_sims;
drop policy if exists "İstifadəçi öz simulyatorunu redaktə edir" on public.teacher_sims;
create policy "İstifadəçi öz simulyatorunu redaktə edir" on public.teacher_sims
  for update using (auth.uid() = owner)
  with check (auth.uid() = owner and status in ('qaralama', 'gozleyir'));

-- Mənbə faylı yükləmək: yalnız öz qovluğuna, yalnız hələ paylaşılmamış öz simulyatoru üçün
drop policy if exists "Mənbə faylı yükləmək" on storage.objects;
create policy "Mənbə faylı yükləmək" on storage.objects
  for insert with check (
    bucket_id = 'menbeler'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.teacher_sims t
      where t.id::text = (storage.foldername(name))[2] and t.owner = auth.uid() and t.status <> 'tesdiq'
    )
  );

-- Müəllim təsdiqini götürmək artıq onun simulyatorlarını gizlətmir (simulyatoru hər kəs hazırlaya bilər)
create or replace function public.admin_muellim_qerar(p_user_id uuid, p_tesdiq boolean)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'icazə yoxdur'; end if;
  update public.muellim_muraciet
    set status = case when p_tesdiq then 'tesdiq' else 'redd' end, reviewed_at = now()
    where user_id = p_user_id;
end;
$$;

-- Admin siyahısı: müəllifin adı və rolu (müəllim / şagird) ilə
drop function if exists public.admin_muellim_simleri();
create or replace function public.admin_muellim_simleri()
returns table (id uuid, ad text, fenn text, seviyye text, ikon text, qisa text, addim_sayi int, menbe_sayi int, status text, muellim text, rol text, updated_at timestamptz)
language plpgsql
security definer set search_path = public
stable
as $$
begin
  if not public.is_admin() then raise exception 'icazə yoxdur'; end if;
  return query
    select t.id, t.ad, t.fenn, t.seviyye, t.ikon, t.qisa, jsonb_array_length(t.addimlar), jsonb_array_length(t.menbeler), t.status,
           coalesce(p.full_name, 'Adsız istifadəçi'),
           case when exists (select 1 from public.muellim_muraciet m where m.user_id = t.owner and m.status = 'tesdiq') then 'muellim'
                else coalesce(p.role, 'secilmeyib') end,
           t.updated_at
    from public.teacher_sims t left join public.profiles p on p.id = t.owner
    where t.status <> 'qaralama'
    order by (t.status = 'gozleyir') desc, t.updated_at desc;
end;
$$;
revoke execute on function public.admin_muellim_simleri() from public, anon;
grant execute on function public.admin_muellim_simleri() to authenticated;

-- 3) AI sorğuları üçün gündəlik limit (API açarının xərcini qorumaq üçün).
--    Vercel funksiyası (api/sim-yarat.js) hər sorğudan əvvəl istifadəçinin öz girişi ilə bu funksiyanı çağırır.
create table if not exists public.ai_istifade (
  user_id uuid not null references auth.users(id) on delete cascade,
  gun date not null default current_date,
  say int not null default 0,
  primary key (user_id, gun)
);
alter table public.ai_istifade enable row level security;
-- Siyasət yoxdur: cədvələ birbaşa heç kim yaza və ya oxuya bilmir, yalnız aşağıdakı funksiya yazır.

-- Qaytarır: 'ok' | 'giris_yox' | 'limit'. Gündəlik limit: 40 sorğu (admin üçün limitsiz).
create or replace function public.ai_sorgu_qeyd()
returns text
language plpgsql
security definer set search_path = public
as $$
declare v int;
begin
  if auth.uid() is null then return 'giris_yox'; end if;
  if public.is_admin() then return 'ok'; end if;
  insert into public.ai_istifade (user_id, gun, say) values (auth.uid(), current_date, 1)
  on conflict (user_id, gun) do update set say = public.ai_istifade.say + 1
  returning say into v;
  if v > 40 then return 'limit'; end if;
  return 'ok';
end;
$$;
revoke execute on function public.ai_sorgu_qeyd() from public, anon;
grant execute on function public.ai_sorgu_qeyd() to authenticated;
