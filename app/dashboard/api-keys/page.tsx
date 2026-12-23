import { redirect } from "next/navigation";
import {
  ApiKeysShell,
  type ApiKeyItem,
} from "@/components/dashboard/api-keys-shell";
import { requireAuth } from "@/lib/api/auth";
import { listOwnedApiKeys } from "@/lib/api/v1/store";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "API keys · Veritas",
  description: "Manage access keys for the Veritas public API.",
};

export default async function ApiKeysPage() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    redirect("/login?error=supabase_not_configured");
  const auth = await requireAuth().catch(() => null);
  if (!auth) redirect("/login?next=%2Fdashboard%2Fapi-keys");
  let initialKeys: ApiKeyItem[] = [];
  let loadError = "";
  try {
    initialKeys = (await listOwnedApiKeys(auth.userId)) as ApiKeyItem[];
  } catch {
    loadError =
      "API keys could not be loaded right now. You can retry after refreshing.";
  }
  const email = auth.supabase.auth
    .getUser()
    .then(({ data }) => data.user?.email ?? "Your account");
  return (
    <ApiKeysShell
      email={await email}
      initialKeys={initialKeys}
      loadError={loadError}
    />
  );
}
