"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/db/supabase-browser";

export function SignOutButton() {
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
    <Button disabled={busy} onClick={signOut} variant="outline">
      {busy ? (
        <LoaderCircle
          aria-hidden="true"
          className="mr-2 animate-spin"
          size={15}
        />
      ) : (
        <LogOut aria-hidden="true" className="mr-2" size={15} />
      )}
      Sign out
    </Button>
  );
}
