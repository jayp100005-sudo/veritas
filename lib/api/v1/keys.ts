import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const API_KEY_SCOPES = ["analyze:write", "analyses:read"] as const;
export type ApiKeyScope = (typeof API_KEY_SCOPES)[number];

export const createApiKeySchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    scopes: z.array(z.enum(API_KEY_SCOPES)).min(1).max(2),
    rate_limit_per_min: z.number().int().min(1).max(1_000).default(20),
  })
  .strict();

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const API_KEY_PATTERN = /^vrt_live_[A-Z2-7]{52}$/;

function encodeBase32(input: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of input) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32[(value << (5 - bits)) & 31];
  return output;
}

export function createApiKey(): {
  secret: string;
  keyPrefix: string;
  keyHash: string;
} {
  const token = encodeBase32(randomBytes(32));
  const secret = `vrt_live_${token}`;
  return {
    secret,
    // Include the key type and eight random characters to make keys identifiable.
    keyPrefix: `vrt_live_${token.slice(0, 8)}`,
    keyHash: hashApiKey(secret),
  };
}

export function hashApiKey(secret: string): string {
  return createHash("sha256").update(secret, "utf8").digest("hex");
}

export function isApiKeyFormatValid(secret: string): boolean {
  return API_KEY_PATTERN.test(secret);
}

export function equalApiKeyHash(
  expectedHex: string,
  storedHex: string,
): boolean {
  if (!/^[a-f\d]{64}$/i.test(expectedHex) || !/^[a-f\d]{64}$/i.test(storedHex))
    return false;
  return timingSafeEqual(
    Buffer.from(expectedHex, "hex"),
    Buffer.from(storedHex, "hex"),
  );
}
