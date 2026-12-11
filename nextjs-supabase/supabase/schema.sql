-- BananaCare: run this once in the Supabase SQL Editor before starting the app.
-- This is the complete database, relationship, trigger, and RLS setup.

create type public.app_role as enum ('farmer', 'admin');
create type public.report_status as enum ('Reported', 'Under Monitoring', 'Resolved');
create type public.assistance_status as enum ('Pending', 'In Progress', 'Completed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'farmer',
  created_at timestamptz not null default now()
);

create table public.farm_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 100),
  contact_number text not null check (char_length(contact_number) between 1 and 30),
  location text not null check (char_length(location) between 1 and 150),
  farm_size numeric(10,2) not null check (farm_size > 0),
  banana_variety text not null check (char_length(banana_variety) between 1 and 80),
  estimated_production numeric(10,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.disease_reports (
  id bigint generated always as identity primary key,
  farmer_id uuid not null references public.farm_profiles(user_id) on delete cascade,
  problem_type text not null check (char_length(problem_type) between 1 and 60),
  affected_area numeric(10,2) not null check (affected_area > 0),
  description text not null check (char_length(description) between 1 and 2000),
  status public.report_status not null default 'Reported',
  remarks text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.assistance_requests (
  id bigint generated always as identity primary key,
  farmer_id uuid not null references public.farm_profiles(user_id) on delete cascade,
  assistance_type text not null check (char_length(assistance_type) between 1 and 80),
  recommendation text not null default '',
  status public.assistance_status not null default 'Pending',
  date_provided date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.farm_profiles (user_id, full_name, contact_number, location, farm_size, banana_variety)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'New farmer'),
    coalesce(new.raw_user_meta_data ->> 'contact_number', 'Not provided'),
    coalesce(new.raw_user_meta_data ->> 'location', 'Not provided'),
    coalesce((new.raw_user_meta_data ->> 'farm_size')::numeric, 1),
    coalesce(new.raw_user_meta_data ->> 'banana_variety', 'Not provided')
  );
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger farm_profiles_updated before update on public.farm_profiles for each row execute procedure public.set_updated_at();
create trigger disease_reports_updated before update on public.disease_reports for each row execute procedure public.set_updated_at();
create trigger assistance_requests_updated before update on public.assistance_requests for each row execute procedure public.set_updated_at();

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;
alter table public.farm_profiles enable row level security;
alter table public.disease_reports enable row level security;
alter table public.assistance_requests enable row level security;

create policy "Users read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "Users read own farm profile" on public.farm_profiles for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "Users create own farm profile" on public.farm_profiles for insert to authenticated with check (user_id = auth.uid());
create policy "Users update own farm profile" on public.farm_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Admins manage farm profiles" on public.farm_profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Farmers read own reports; admins read all" on public.disease_reports for select to authenticated using (farmer_id = auth.uid() or public.is_admin());
create policy "Farmers create reports" on public.disease_reports for insert to authenticated with check (farmer_id = auth.uid() and not public.is_admin());
create policy "Admins update reports" on public.disease_reports for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Farmers delete own reports; admins delete all" on public.disease_reports for delete to authenticated using (farmer_id = auth.uid() or public.is_admin());
create policy "Farmers read own requests; admins read all" on public.assistance_requests for select to authenticated using (farmer_id = auth.uid() or public.is_admin());
create policy "Farmers create requests" on public.assistance_requests for insert to authenticated with check (farmer_id = auth.uid() and not public.is_admin());
create policy "Admins update requests" on public.assistance_requests for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Farmers delete own requests; admins delete all" on public.assistance_requests for delete to authenticated using (farmer_id = auth.uid() or public.is_admin());

-- After registering the first staff account through the app, promote it once:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'staff@example.com');
