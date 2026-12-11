-- Run this only if you already ran the first version of schema.sql.
-- It makes the admin dashboard's farmer-name joins a direct relationship.

alter table public.disease_reports
  drop constraint if exists disease_reports_farmer_id_fkey,
  add constraint disease_reports_farmer_id_fkey
    foreign key (farmer_id) references public.farm_profiles(user_id) on delete cascade;

alter table public.assistance_requests
  drop constraint if exists assistance_requests_farmer_id_fkey,
  add constraint assistance_requests_farmer_id_fkey
    foreign key (farmer_id) references public.farm_profiles(user_id) on delete cascade;
