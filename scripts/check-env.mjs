import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const envPath = resolve(process.cwd(), ".env.local");
const required = [
  "GEMINI_API_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "APP_URL",
];

if (!existsSync(envPath)) {
  console.error("Missing .env.local. Copy .env.example and add your values.");
  process.exitCode = 1;
} else {
  const contents = readFileSync(envPath, "utf8");
  const values = new Map(
    contents.split(/\r?\n/).flatMap((line) => {
      const match = /^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
      return match ? [[match[1], match[2].replace(/^['"]|['"]$/g, "")]] : [];
    }),
  );

  const missing = required.filter((name) => !values.get(name));
  const supabaseUrl = values.get("NEXT_PUBLIC_SUPABASE_URL");
  const appUrl = values.get("APP_URL");
  const invalidUrls = [];
  for (const [name, value] of [
    ["NEXT_PUBLIC_SUPABASE_URL", supabaseUrl],
    ["APP_URL", appUrl],
  ]) {
    if (!value) continue;
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
        invalidUrls.push(name);
    } catch {
      invalidUrls.push(name);
    }
  }

  if (missing.length || invalidUrls.length) {
    if (missing.length)
      console.error(`Missing values: ${missing.join(", ")}`);
    if (invalidUrls.length)
      console.error(`Invalid HTTP(S) URLs: ${invalidUrls.join(", ")}`);
    process.exitCode = 1;
  } else {
    console.log("Local environment variables are present and URLs are valid.");
    console.log(
      "This check does not validate provider credentials or Supabase project setup.",
    );
  }
}
