import Link from "next/link";
import { ArrowRight, BookOpen, Code2, ShieldCheck } from "lucide-react";
import { ScalarReference } from "@/components/docs/scalar-reference";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata = {
  title: "API documentation · Veritas",
  description:
    "Quickstart, authentication, rate limits, errors, and interactive OpenAPI reference for Veritas API v1.",
};

const curlExample = `curl --request POST "$VERITAS_BASE_URL/api/v1/analyze" \\
  --header "Authorization: Bearer $VERITAS_API_KEY" \\
  --header "Content-Type: application/json" \\
  --data '{"text":"The city council voted unanimously to approve the public transit budget."}'`;

const javascriptExample = `const response = await fetch(
  \`\${process.env.VERITAS_BASE_URL}/api/v1/analyze\`,
  {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${process.env.VERITAS_API_KEY}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: "The city council voted unanimously to approve the public transit budget.",
    }),
  },
);

if (!response.ok) {
  const { error } = await response.json();
  throw new Error(\`\${error.code}: \${error.message}\`);
}

const { data, request_id } = await response.json();
console.log(data.result.verdict, data.result.credibility_score, request_id);`;

const pythonExample = `import os
import requests

response = requests.post(
    f"{os.environ['VERITAS_BASE_URL']}/api/v1/analyze",
    headers={
        "Authorization": f"Bearer {os.environ['VERITAS_API_KEY']}",
        "Content-Type": "application/json",
    },
    json={
        "text": "The city council voted unanimously to approve the public transit budget."
    },
    timeout=120,
)
response.raise_for_status()
payload = response.json()
print(payload["data"]["result"]["verdict"])
print(payload["data"]["result"]["credibility_score"])`;

function CodeBlock({ title, code }: { title: string; code: string }) {
  return (
    <div className="border-border overflow-hidden rounded-2xl border bg-[#0b1526] text-slate-100">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <span className="text-xs font-semibold">{title}</span>
        <span className="text-[10px] tracking-wide text-slate-400 uppercase">
          Server-side example
        </span>
      </div>
      <pre className="overflow-x-auto p-4 text-xs leading-6">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function ApiDocsPage() {
  return (
    <main className="dashboard-shell min-h-screen">
      <header className="site-header border-border flex h-[72px] items-center justify-between border-b px-4 sm:px-7">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="brand-mark text-primary-foreground grid size-9 place-items-center rounded-xl">
            <ShieldCheck size={18} />
          </span>
          <span className="font-semibold tracking-tight">
            Veritas<span className="text-primary">.</span>
            <span className="text-muted-foreground ml-2 text-xs font-normal">
              API docs
            </span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/api-keys"
            className="text-muted-foreground hover:text-foreground hidden rounded-lg px-3 py-2 text-sm font-medium sm:inline-flex"
          >
            API keys
          </Link>
          <Link
            href="/analyze"
            className="bg-primary text-primary-foreground inline-flex items-center rounded-xl px-3 py-2 text-xs font-semibold sm:px-4 sm:text-sm"
          >
            Try Veritas <ArrowRight size={14} className="ml-2" />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-7 sm:py-12">
        <section className="border-border bg-card relative overflow-hidden rounded-[1.6rem] border p-6 shadow-[0_24px_90px_-60px_rgba(12,31,55,.55)] sm:p-10">
          <div className="from-primary/10 pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-gradient-to-l to-transparent sm:block" />
          <div className="relative max-w-2xl">
            <span className="border-primary/15 bg-primary/[.06] text-primary inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold tracking-wide">
              <BookOpen size={13} /> Developer guide · v1
            </span>
            <h1 className="mt-4 text-3xl font-semibold tracking-[-.055em] sm:text-5xl sm:leading-[1.08]">
              Verification, ready to integrate.
            </h1>
            <p className="text-muted-foreground mt-4 max-w-xl text-sm leading-6 sm:text-base sm:leading-7">
              Submit an article, receive claim-level evidence and a transparent
              credibility assessment, then keep the result with your account.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#quickstart"
                className="bg-primary text-primary-foreground inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold"
              >
                Quickstart <ArrowRight className="ml-2" size={15} />
              </a>
              <a
                href="#api-reference"
                className="border-border hover:bg-muted inline-flex h-10 items-center rounded-xl border px-4 text-sm font-semibold"
              >
                <Code2 className="mr-2" size={15} />
                Try an endpoint
              </a>
              <a
                href="/api/v1/openapi"
                className="text-primary inline-flex h-10 items-center px-2 text-sm font-semibold hover:underline"
              >
                Download OpenAPI JSON
              </a>
            </div>
          </div>
        </section>

        <section id="quickstart" className="scroll-mt-6 pt-12">
          <div className="mb-5">
            <p className="text-primary text-[11px] font-semibold tracking-[.15em] uppercase">
              Quickstart
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              Make your first request
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Set your base URL and keep the API key in a trusted server
              environment.
            </p>
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            <CodeBlock title="curl" code={curlExample} />
            <CodeBlock title="JavaScript · Node.js" code={javascriptExample} />
            <CodeBlock title="Python · requests" code={pythonExample} />
          </div>
          <p className="text-muted-foreground mt-3 text-xs leading-5">
            A successful request returns HTTP 201 with a{" "}
            <code className="text-foreground">data.result</code> object. Results
            are AI-assisted assessments, not absolute truth; inspect the
            evidence and limitations.
          </p>
        </section>

        <section id="authentication" className="scroll-mt-6 pt-12">
          <div className="mb-5">
            <p className="text-primary text-[11px] font-semibold tracking-[.15em] uppercase">
              Authentication
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              Keep credentials server-side
            </h2>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <article className="border-border bg-card rounded-2xl border p-5 sm:p-6">
              <h3 className="text-sm font-semibold">API key header</h3>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                Use either <code>Authorization: Bearer &lt;key&gt;</code> or{" "}
                <code>X-API-Key: &lt;key&gt;</code>. Create a key in your
                signed-in dashboard. The full <code>vrt_live_…</code> secret is
                shown once; store it in a server-side secret manager.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="bg-primary/10 text-primary rounded-lg px-2.5 py-1.5 text-xs font-semibold">
                  analyze:write
                </span>
                <span className="bg-primary/10 text-primary rounded-lg px-2.5 py-1.5 text-xs font-semibold">
                  analyses:read
                </span>
              </div>
            </article>
            <article className="border-border bg-card rounded-2xl border p-5 sm:p-6">
              <h3 className="text-sm font-semibold">Least privilege</h3>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                Grant only the scopes the integration needs. Never expose API
                keys in browser JavaScript, mobile apps, source control, or
                public issue reports. Revoke a key from the dashboard if it may
                have been exposed.
              </p>
              <Link
                href="/dashboard/api-keys"
                className="text-primary mt-4 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
              >
                Manage API keys <ArrowRight size={13} />
              </Link>
            </article>
          </div>
        </section>

        <section id="rate-limits" className="scroll-mt-6 pt-12">
          <div className="mb-5">
            <p className="text-primary text-[11px] font-semibold tracking-[.15em] uppercase">
              Limits and responses
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              Rate limits
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              The default is 20 requests per minute per API key. It can be set
              from 1 to 1,000 when a key is created.
            </p>
          </div>
          <div className="border-border bg-card overflow-hidden rounded-2xl border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-muted/40 text-muted-foreground text-[11px] tracking-wide uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Response header</th>
                    <th className="px-5 py-3 font-semibold">Meaning</th>
                    <th className="px-5 py-3 font-semibold">Example</th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  <tr>
                    <td className="px-5 py-3 font-mono text-xs">
                      X-RateLimit-Limit
                    </td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Allowed requests per active window
                    </td>
                    <td className="px-5 py-3 font-mono text-xs">20</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-mono text-xs">
                      X-RateLimit-Remaining
                    </td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Requests remaining in the window
                    </td>
                    <td className="px-5 py-3 font-mono text-xs">19</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-mono text-xs">
                      X-RateLimit-Reset
                    </td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Window reset time, Unix seconds
                    </td>
                    <td className="px-5 py-3 font-mono text-xs">1766505600</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-mono text-xs">Retry-After</td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Wait this many seconds after a 429
                    </td>
                    <td className="px-5 py-3 font-mono text-xs">12</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="errors" className="scroll-mt-6 pt-12">
          <div className="mb-5">
            <p className="text-primary text-[11px] font-semibold tracking-[.15em] uppercase">
              Error reference
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              Handle errors consistently
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Errors use{" "}
              <code>{`{ "error": { "code", "message" }, "request_id" }`}</code>.
              Include the request ID when asking for support.
            </p>
          </div>
          <div className="border-border bg-card overflow-hidden rounded-2xl border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-muted/40 text-muted-foreground text-[11px] tracking-wide uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Meaning</th>
                    <th className="px-5 py-3 font-semibold">What to do</th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  <tr>
                    <td className="px-5 py-3 font-mono">400</td>
                    <td className="px-5 py-3">Invalid request or cursor</td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Correct the JSON body or query value.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-mono">401</td>
                    <td className="px-5 py-3">
                      Missing, invalid, or revoked key
                    </td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Check the server-side credential or create a new key.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-mono">403</td>
                    <td className="px-5 py-3">Required scope is missing</td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Create a key with the needed scope.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-mono">404</td>
                    <td className="px-5 py-3">Analysis or API key not found</td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Confirm the UUID belongs to this account.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-mono">413 / 415</td>
                    <td className="px-5 py-3">
                      Body too large / unsupported media type
                    </td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Use a supported JSON body within the size limit.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-mono">422</td>
                    <td className="px-5 py-3">
                      Article content could not be extracted
                    </td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Paste the article text directly.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-mono">429</td>
                    <td className="px-5 py-3">
                      Rate limit or provider quota reached
                    </td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Wait for Retry-After, then retry with backoff.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-mono">
                      500 / 502 / 503 / 504
                    </td>
                    <td className="px-5 py-3">
                      Server, provider, storage, or timeout issue
                    </td>
                    <td className="text-muted-foreground px-5 py-3 text-xs">
                      Retry transient errors and retain request_id for support.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <div id="api-reference" className="scroll-mt-6 pt-12">
          <ScalarReference />
        </div>
        <footer className="border-border text-muted-foreground mt-12 flex flex-col gap-3 border-t pt-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <span>
            Veritas provides AI-assisted assessments, not absolute truth.
          </span>
          <Link href="/" className="hover:text-primary">
            Back to Veritas <ArrowRight className="ml-1 inline" size={12} />
          </Link>
        </footer>
      </div>
    </main>
  );
}
