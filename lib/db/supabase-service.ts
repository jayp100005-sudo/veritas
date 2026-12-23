import { createClient } from "@supabase/supabase-js";
import { ApiError } from "@/lib/api/errors";

/** Create this client only inside server-side API routes. */
export function createSupabaseServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey)
    throw new ApiError(
      "API_NOT_CONFIGURED",
      "The public API is not configured.",
      503,
    );

  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
