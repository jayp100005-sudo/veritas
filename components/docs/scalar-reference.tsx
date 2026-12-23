"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

type ScalarConfiguration = {
  url: string;
  theme: "default";
  layout: "modern";
  darkMode: boolean;
  hideTestRequestButton: false;
  hideDarkModeToggle: false;
  showDeveloperTools: "never";
  metaData: { title: string; description: string };
};

declare global {
  interface Window {
    Scalar?: {
      createApiReference: (
        selector: string | HTMLElement,
        configuration: ScalarConfiguration,
      ) => unknown;
    };
  }
}

const SCALAR_BUNDLE =
  "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.89.0";

export function ScalarReference() {
  const [failed, setFailed] = useState(false);
  const mounted = useRef(false);

  function mountReference() {
    if (mounted.current) return;
    const root = document.getElementById("veritas-scalar-reference");
    if (!root || !window.Scalar?.createApiReference) {
      setFailed(true);
      return;
    }
    window.Scalar.createApiReference(root, {
      url: "/api/v1/openapi",
      theme: "default",
      layout: "modern",
      darkMode: document.documentElement.classList.contains("dark"),
      hideTestRequestButton: false,
      hideDarkModeToggle: false,
      showDeveloperTools: "never",
      metaData: {
        title: "Veritas API Reference",
        description: "Interactive reference for the Veritas v1 API.",
      },
    });
    mounted.current = true;
    setFailed(false);
  }

  useEffect(() => {
    if (window.Scalar?.createApiReference) mountReference();
  }, []);

  return (
    <section aria-labelledby="interactive-reference-heading">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-primary text-[11px] font-semibold tracking-[.15em] uppercase">
            Explore every operation
          </p>
          <h2
            id="interactive-reference-heading"
            className="mt-1 text-2xl font-semibold tracking-tight"
          >
            Interactive API reference
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Inspect schemas, set authentication, and try requests against this
            deployment.
          </p>
        </div>
        <a
          href="/api/v1/openapi"
          className="text-primary inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
        >
          Open the OpenAPI JSON <ExternalLink size={13} />
        </a>
      </div>
      <Script
        src={SCALAR_BUNDLE}
        strategy="afterInteractive"
        onReady={mountReference}
        onError={() => setFailed(true)}
      />
      <div
        id="veritas-scalar-reference"
        className="border-border bg-card min-h-[720px] overflow-hidden rounded-2xl border"
      />
      {failed && (
        <div
          role="status"
          className="border-border bg-card mt-3 flex flex-col gap-3 rounded-xl border p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-muted-foreground flex items-start gap-2">
            <AlertCircle className="mt-0.5 shrink-0 text-amber-600" size={16} />
            Scalar could not load from its CDN. The OpenAPI document and
            examples above remain available.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.location.reload()}
          >
            Retry reference
          </Button>
        </div>
      )}
    </section>
  );
}
