"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";

  return (
    <Button
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="size-10 rounded-full"
      onClick={() => setTheme(dark ? "light" : "dark")}
      size="icon"
      variant="outline"
    >
      {dark ? (
        <Sun aria-hidden="true" size={17} />
      ) : (
        <Moon aria-hidden="true" size={17} />
      )}
    </Button>
  );
}
