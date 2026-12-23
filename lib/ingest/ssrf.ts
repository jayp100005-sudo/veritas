import dns from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { ApiError } from "@/lib/api/errors";

const privateIpv6Ranges = new BlockList();
for (const [subnet, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
  ["2001:db8::", 32],
  ["2001::", 23],
  ["2002::", 16],
  ["64:ff9b::", 96],
  ["64:ff9b:1::", 48],
] as const) {
  privateIpv6Ranges.addSubnet(subnet, prefix, "ipv6");
}

function ipv4Number(address: string): number[] | null {
  if (isIP(address) !== 4) return null;
  return address.split(".").map(Number);
}

function isPrivateIpv4(address: string): boolean {
  const [a, b, c] = ipv4Number(address) ?? [];
  if (a === undefined) return true;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b! >= 64 && b! <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b! >= 16 && b! <= 31) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 198 && (b === 18 || b === 19 || b === 51)) ||
    (a === 203 && b === 0 && c === 113)
  );
}

function expandIpv6(address: string): number[] | null {
  let value = address.toLowerCase().split("%", 1)[0]!;
  if (value.includes(".")) {
    const lastColon = value.lastIndexOf(":");
    const ipv4 = ipv4Number(value.slice(lastColon + 1));
    if (!ipv4) return null;
    value = `${value.slice(0, lastColon)}:${((ipv4[0]! << 8) | ipv4[1]!).toString(16)}:${((ipv4[2]! << 8) | ipv4[3]!).toString(16)}`;
  }

  const halves = value.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return null;
  const groups = [
    ...left,
    ...Array.from({ length: missing }, () => "0"),
    ...right,
  ].map((part) => Number.parseInt(part, 16));
  return groups.length === 8 && groups.every(Number.isFinite) ? groups : null;
}

function mappedIpv4(address: string): string | null {
  const groups = expandIpv6(address);
  if (!groups) return null;
  const mapped =
    groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff;
  if (!mapped) return null;
  return [
    groups[6]! >> 8,
    groups[6]! & 255,
    groups[7]! >> 8,
    groups[7]! & 255,
  ].join(".");
}

export function isPrivateAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) return isPrivateIpv4(address);
  if (version !== 6) return true;
  const embeddedIpv4 = mappedIpv4(address);
  if (embeddedIpv4) return isPrivateIpv4(embeddedIpv4);
  return privateIpv6Ranges.check(address.split("%", 1)[0]!, "ipv6");
}

export function validatePublicUrl(value: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ApiError("INVALID_URL", "Enter a valid article URL.", 400);
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new ApiError(
      "INVALID_URL",
      "Only public HTTP or HTTPS article URLs are supported.",
      400,
    );
  if (
    url.port &&
    !(
      (url.protocol === "http:" && url.port === "80") ||
      (url.protocol === "https:" && url.port === "443")
    )
  )
    throw new ApiError(
      "URL_NOT_ALLOWED",
      "Article URLs must use the standard HTTP or HTTPS port.",
      400,
    );

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    (isIP(hostname) > 0 && isPrivateAddress(hostname))
  )
    throw new ApiError(
      "URL_NOT_ALLOWED",
      "This URL points to a local or restricted network address.",
      400,
    );
  url.hash = "";
  return url;
}

export function assertPublicDnsResults(
  records: ReadonlyArray<{ address: string }>,
): string {
  if (
    records.length === 0 ||
    records.some((record) => isPrivateAddress(record.address))
  )
    throw new ApiError(
      "URL_NOT_ALLOWED",
      "The article host resolves to a local or restricted network address.",
      400,
    );
  return records[0]!.address;
}

export async function resolvePublicAddress(
  hostname: string,
  timeoutMs: number,
): Promise<string> {
  if (isIP(hostname)) {
    if (isPrivateAddress(hostname))
      throw new ApiError(
        "URL_NOT_ALLOWED",
        "This URL points to a local or restricted network address.",
        400,
      );
    return hostname;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const records = await Promise.race([
      dns.lookup(hostname, { all: true, verbatim: true }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new ApiError(
                "ARTICLE_FETCH_TIMEOUT",
                "Fetching the article took too long.",
                504,
              ),
            ),
          timeoutMs,
        );
      }),
    ]);
    return assertPublicDnsResults(records);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      "ARTICLE_UNREACHABLE",
      "The article host could not be reached.",
      502,
    );
  } finally {
    if (timer) clearTimeout(timer);
  }
}
