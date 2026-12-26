# Veritas

Veritas is a news verification assistant built with Next.js 15, TypeScript,
Tailwind CSS, Supabase Auth/Postgres, and the server-side Gemini SDK. Its output
is an AI-assisted assessment, not absolute truth. Always review cited evidence
and limitations independently.

## Local setup

1. Install the supported Node.js version used by your Next.js environment and
   run `npm install`.
2. Copy `.env.example` to `.env.local`. Fill in the values below using your own
   provider projects. Do not commit `.env.local`.
3. Run `npm run doctor` to check that required values exist and that the two
   URL values are valid. This does not verify that credentials work.
4. Review and apply the SQL migrations in `supabase/migrations` to the intended
   Supabase project. The migration notes in [supabase/README.md](supabase/README.md)
   explain the schema and policies; these migrations are not applied
   automatically by the app.
5. In Supabase Auth, enable Email and optionally Google. Add
   `http://localhost:3000/auth/callback` and your deployed
   `${APP_URL}/auth/callback` to the allowed redirect URLs. For Google, also
   configure the OAuth client in the Supabase provider settings.
6. Start the site with `npm run dev` and open `http://localhost:3000`.

| Variable | Used for | Required to use |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server-side Gemini analysis | Real text, URL, and image assessments |
| `GEMINI_MODEL` | Gemini model selection | Optional; defaults to `gemini-3.5-flash-lite` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase browser and server auth clients | Sign-in and account features |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public client key | Sign-in and account features |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only database operations | Saved analyses, API key management, and API key storage |
| `APP_URL` | Redirect and CORS origin | Local/deployed URL behavior |

The `NEXT_PUBLIC_` values are public by design. Never put the Gemini key or
Supabase service role key in browser code, a public variable, or source control.

## Main pages

- `/` — landing page
- `/workspace` and `/analyze` — guest-capable verification workspace (guest
  analysis is limited)
- `/login` and `/signup` — Supabase Auth pages
- `/dashboard` — saved account analyses
- `/dashboard/api-keys` — create and revoke public API keys
- `/docs` — quickstart and interactive API reference
- `/api/v1/openapi` — public OpenAPI 3.1 document

Real analysis needs a working Gemini API key. Account history and API key
management need a configured Supabase project, the reviewed migrations, and the
server-only service role key. Without those services the app still builds and
the public landing/docs pages work, while dependent actions return setup or
service errors instead of made-up analysis results.

## Checks

```sh
npm run doctor
npm run typecheck
npm run lint
npm test
npm run build
```

## Deployment

Deploy the Next.js app to Vercel, set the environment variables in the Vercel
project settings for each environment, and set `APP_URL` to the exact HTTPS
origin. Apply the reviewed Supabase migrations separately. Configure the same
Auth callback URL in Supabase. Do not rely on Vercel build success as proof that
Gemini credentials, OAuth, database policies, or database migrations work; run
the corresponding smoke checks against the configured project.
