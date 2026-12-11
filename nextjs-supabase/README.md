# BananaCare - Next.js + Supabase

The IT 415 bonus-stack migration of BananaCare. It replaces the Flask backend
with Next.js App Router, Supabase Auth, PostgreSQL, and Row Level Security.

## Included requirements

- Farmer sign-up, sign-in, sign-out, and email-confirmation callback
- Farmer and Admin roles, enforced by Supabase RLS
- Four related tables: `profiles`, `farm_profiles`, `disease_reports`, and
  `assistance_requests`
- Front-end CRUD for condition reports and assistance requests
- Administrator-wide monitoring, status updates, recommendations, and deletion
- Responsive user interface and server-side feedback messages

## Local setup

1. Create a Supabase project.
2. Open **SQL Editor**, paste and run `supabase/schema.sql`.
3. In **Authentication → URL Configuration**, set the Site URL to
   `http://localhost:3000` and add `http://localhost:3000/auth/callback` as a
   redirect URL.
4. Copy `.env.example` to `.env.local`, then add your Project URL and
   publishable key from Supabase **Connect**.
5. Install and run:

   ```bash
   npm install
   npm run dev
   ```

6. Register one farmer and one staff account. Run the commented promotion SQL
   at the end of `supabase/schema.sql` once to make the staff account an admin.

## Vercel deployment

1. Push the `nextjs-supabase` folder to GitHub as the repository root, or
   import it as a monorepo project with Root Directory set to `nextjs-supabase`.
2. In Vercel → Project → Settings → Environment Variables, add:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and
   `NEXT_PUBLIC_SITE_URL` (set to the production Vercel URL).
3. In Supabase Authentication URL Configuration, add:
   `https://YOUR-VERCEL-DOMAIN/auth/callback` and change Site URL to the Vercel
   production URL.
4. Deploy. Vercel automatically detects the Next.js App Router app.

Never expose a Supabase `service_role` key in this project or in Vercel.
