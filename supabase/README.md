# Supabase setup

## Configure Auth

1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the Supabase project API settings.
2. In **Authentication → URL Configuration**, add `http://localhost:3000/auth/callback` and the deployed `${APP_URL}/auth/callback` as redirect URLs.
3. Enable Email authentication. Enable Google and add the Google OAuth client credentials in the Supabase provider settings.

The browser and SSR clients use only the public anon key. `SUPABASE_SERVICE_ROLE_KEY` is not read by the auth clients and must never be exposed to browser code.

## Review and apply the schema

The SQL in `migrations/20261222000100_initial_schema.sql` is a draft migration. It has **not** been applied to any Supabase project. Review it first, then apply it through the Supabase SQL Editor or the Supabase CLI after linking the intended project. Do not apply it to production without reviewing the policies and constraints.

The migration creates a profile on signup and enables RLS on all four tables. User-facing rows are scoped to `auth.uid()`. Usage logs are read-only for users and visible only when their API key belongs to that user. Anonymous analyses have a null `user_id` and are intentionally not visible through authenticated user policies.
