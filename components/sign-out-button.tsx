"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/db/supabase-browser";

export function SignOutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <Button
      aria-label={compact ? "Sign out" : undefined}
      disabled={busy}
      onClick={signOut}
      size={compact ? "icon" : "default"}
      title={compact ? "Sign out" : undefined}
      variant="outline"
    >
      {busy ? (
        <LoaderCircle
          aria-hidden="true"
          className="mr-2 animate-spin"
          size={15}
        />
      ) : (
        <LogOut aria-hidden="true" className="mr-2" size={15} />
      )}
      {!compact && "Sign out"}
    </Button>
  );
}
