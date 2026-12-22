import { ApiError } from "@/lib/api/errors";
import { createSupabaseServerClient } from "@/lib/db/supabase-server";

export type AuthenticatedContext = {
  userId: string;
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>;
};

export async function getOptionalAuth(): Promise<AuthenticatedContext | null> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    return null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    return { userId: data.user.id, supabase };
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<AuthenticatedContext> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    throw new ApiError(
      "AUTH_NOT_CONFIGURED",
      "User history is unavailable until Supabase is configured.",
      503,
    );
  const context = await getOptionalAuth();
  if (!context)
    throw new ApiError(
      "UNAUTHENTICATED",
      "Sign in to access this resource.",
      401,
    );
  return context;
}
