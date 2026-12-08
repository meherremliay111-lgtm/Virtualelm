-- Yeni simulyator üçün baxış sayğacı: "maddexasse" (Təbiət, 6-cı sinif: Maddənin fiziki xassələri).
-- Supabase → SQL Editor → New query → bu faylı yapışdırın → Run. Bir neçə dəfə işə salmaq təhlükəsizdir.
-- Bunu etməsəniz də simulyator işləyir, sadəcə onun baxış sayı hesablanmır.
create or replace function public.increment_view(p_sim_id text)
returns bigint
language plpgsql
security definer set search_path = public
as $$
declare v bigint;
begin
  if p_sim_id is null or p_sim_id not in
     ('ohm', 'atis', 'ph', 'bitki', 'qics', 'ekosistem', 'kesrler', 'fesiller', 'robot', 'sulfat', 'qicsyol', 'maddexasse') then
    raise exception 'yanlış sim_id';
  end if;
  insert into public.sim_views (sim_id, views) values (p_sim_id, 1)
  on conflict (sim_id) do update
    set views = public.sim_views.views + 1, updated_at = now()
  returning views into v;
  return v;
end;
$$;

grant execute on function public.increment_view(text) to anon, authenticated;
