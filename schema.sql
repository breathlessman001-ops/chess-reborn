create table public.profiles(
 id uuid primary key references auth.users on delete cascade,
 username text unique not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
 xp int not null default 0, coins int not null default 0, rating int not null default 1000,
 wins int not null default 0, losses int not null default 0, draws int not null default 0);
create table public.matches(
 id bigint generated always as identity primary key,
 gold uuid not null references public.profiles, crimson uuid not null references public.profiles,
 winner smallint not null check (winner in (-1,0,1)), reason text, plies int, counted boolean not null,
 created_at timestamptz not null default now());
alter table public.profiles enable row level security;
alter table public.matches enable row level security;
create policy "profiles are public" on public.profiles for select using (true);
create policy "rename self" on public.profiles for update using (auth.uid()=id) with check (auth.uid()=id);
create policy "see own matches" on public.matches for select using (auth.uid() in (gold,crimson));
revoke insert,update,delete on public.profiles, public.matches from anon, authenticated;
grant update(username) on public.profiles to authenticated;

create function public.new_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.profiles(id,username) values(new.id,'player_'||substr(replace(new.id::text,'-',''),1,12)); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function public.new_profile();

-- Only the game server may call this.
create function public.record_match(p_gold uuid,p_crimson uuid,p_winner int,p_reason text,p_plies int)
returns void language plpgsql security definer set search_path='' as $$
declare g int; c int; e numeric; ok boolean; d int;
begin
 if p_gold=p_crimson then return; end if;
 perform 1 from public.profiles where id in (p_gold,p_crimson) order by id for update;
 -- anti-farming: short games and a 4th+ game against the same player in 24h give nothing
 ok := p_plies>=20 and (select count(*) from public.matches where counted and created_at>now()-interval '1 day'
   and gold in (p_gold,p_crimson) and crimson in (p_gold,p_crimson))<3;
 insert into public.matches(gold,crimson,winner,reason,plies,counted) values(p_gold,p_crimson,p_winner,p_reason,p_plies,ok);
 if not ok then return; end if;
 select rating into g from public.profiles where id=p_gold;
 select rating into c from public.profiles where id=p_crimson;
 e := 1/(1+power(10,(c-g)/400.0));
 d := round(32*((case p_winner when 0 then 1 when 1 then 0 else 0.5 end)-e));
 update public.profiles set
  rating = rating + case when id=p_gold then d else -d end,
  wins = wins + (p_winner = case when id=p_gold then 0 else 1 end)::int,
  losses = losses + (p_winner = case when id=p_gold then 1 else 0 end)::int,
  draws = draws + (p_winner=-1)::int,
  xp = xp + case when p_winner=-1 then 50 when p_winner = case when id=p_gold then 0 else 1 end then 100 else 25 end,
  coins = coins + case when p_winner = case when id=p_gold then 0 else 1 end then 20 else 5 end
 where id in (p_gold,p_crimson);
end $$;
revoke execute on function public.record_match from public, anon, authenticated;
grant execute on function public.record_match to service_role;
