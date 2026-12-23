import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  analyzeBodySchema,
  analysesQuerySchema,
  analysisIdSchema,
} from "@/lib/api/v1/handlers";
import { API_KEY_SCOPES, createApiKeySchema } from "@/lib/api/v1/keys";
import { finalResultSchema } from "@/lib/ai/schemas";
import { GET as getOpenApiDocument } from "@/app/api/v1/openapi/route";

type JsonSchema = {
  type?: string;
  format?: string;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
  default?: unknown;
  enum?: unknown[];
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  required?: string[];
  anyOf?: Array<{ required?: string[]; type?: string; format?: string }>;
  additionalProperties?: boolean;
};
type OpenApiDocument = {
  openapi: string;
  paths: Record<string, Record<string, unknown>>;
  components: { schemas: Record<string, JsonSchema> };
};

const document = JSON.parse(
  readFileSync(join(process.cwd(), "public/openapi.json"), "utf8"),
) as OpenApiDocument;
const rawDocument = document as unknown as Record<string, unknown>;

function resolveReference(reference: string): unknown {
  if (!reference.startsWith("#/")) return undefined;
  return reference
    .slice(2)
    .split("/")
    .map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"))
    .reduce<unknown>((value, part) => {
      if (typeof value !== "object" || value === null) return undefined;
      return (value as Record<string, unknown>)[part];
    }, rawDocument);
}

describe("OpenAPI document", () => {
  it("describes every implemented v1 route and supported method", () => {
    expect(document.openapi).toBe("3.1.0");
    expect(Object.keys(document.paths).sort()).toEqual(
      [
        "/api/v1/analyze",
        "/api/v1/analyses",
        "/api/v1/analyses/{id}",
        "/api/v1/health",
        "/api/v1/keys",
        "/api/v1/keys/{id}",
        "/api/v1/openapi",
      ].sort(),
    );
    expect(document.paths["/api/v1/analyze"]).toHaveProperty("post");
    expect(document.paths["/api/v1/analyses"]).toHaveProperty("get");
    expect(document.paths["/api/v1/analyses/{id}"]).toHaveProperty("get");
    expect(document.paths["/api/v1/health"]).toHaveProperty("get");
    expect(document.paths["/api/v1/keys"]).toHaveProperty("get");
    expect(document.paths["/api/v1/keys"]).toHaveProperty("post");
    expect(document.paths["/api/v1/keys/{id}"]).toHaveProperty("delete");
    expect(document.paths["/api/v1/openapi"]).toHaveProperty("get");
  });

  it("uses only resolvable local OpenAPI references", () => {
    const references: string[] = [];
    const visit = (value: unknown) => {
      if (Array.isArray(value)) {
        value.forEach(visit);
      } else if (typeof value === "object" && value !== null) {
        for (const [key, child] of Object.entries(value)) {
          if (key === "$ref" && typeof child === "string")
            references.push(child);
          else visit(child);
        }
      }
    };
    visit(document);
    expect(references.length).toBeGreaterThan(0);
    for (const reference of references)
      expect(resolveReference(reference), reference).toBeDefined();
  });

  it("uses a unique operationId for every documented method", () => {
    const operationIds = Object.values(document.paths).flatMap((path) =>
      Object.values(path).map(
        (operation) =>
          (operation as { operationId?: string }).operationId ?? "",
      ),
    );
    expect(operationIds.every(Boolean)).toBe(true);
    expect(new Set(operationIds).size).toBe(operationIds.length);
  });

  it("serves the committed document from the v1 route", async () => {
    const response = getOpenApiDocument();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    await expect(response.json()).resolves.toMatchObject({ openapi: "3.1.0" });
  });

  it("keeps analysis request constraints aligned with the runtime Zod schema", () => {
    const schema = document.components.schemas.AnalyzeRequest;
    const text = schema.properties?.text;
    const url = schema.properties?.url;
    expect(schema.additionalProperties).toBe(false);
    expect(schema.anyOf).toEqual([
      { required: ["text"] },
      { required: ["url"] },
    ]);
    expect(text?.minLength).toBe(1);
    expect(text?.maxLength).toBe(1_000_000);
    expect(url?.minLength).toBe(1);
    expect(url?.maxLength).toBe(2_048);
    expect(url?.format).toBe("uri");
    expect(analyzeBodySchema.safeParse({}).success).toBe(false);
    expect(analyzeBodySchema.safeParse({ text: " " }).success).toBe(false);
    expect(
      analyzeBodySchema.safeParse({ text: "x".repeat(text!.maxLength!) })
        .success,
    ).toBe(true);
    expect(
      analyzeBodySchema.safeParse({ text: "x".repeat(text!.maxLength! + 1) })
        .success,
    ).toBe(false);
    expect(
      analyzeBodySchema.safeParse({ text: "valid", unknown: true }).success,
    ).toBe(false);
  });

  it("keeps list query defaults and bounds aligned with Zod", () => {
    const getOperation = document.paths["/api/v1/analyses"]?.get as {
      parameters: Array<{ name: string; schema: JsonSchema }>;
    };
    const limit = getOperation.parameters.find(
      (parameter) => parameter.name === "limit",
    )?.schema;
    const cursor = getOperation.parameters.find(
      (parameter) => parameter.name === "cursor",
    )?.schema;
    expect(limit).toMatchObject({
      type: "integer",
      minimum: 1,
      maximum: 100,
      default: 20,
    });
    expect(cursor).toMatchObject({
      type: "string",
      minLength: 1,
      maxLength: 1_000,
    });
    expect(analysesQuerySchema.parse({}).limit).toBe(20);
    expect(analysesQuerySchema.safeParse({ limit: 1 }).success).toBe(true);
    expect(analysesQuerySchema.safeParse({ limit: 100 }).success).toBe(true);
    expect(analysesQuerySchema.safeParse({ limit: 0 }).success).toBe(false);
    expect(analysesQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
    expect(
      analysesQuerySchema.safeParse({ cursor: "x".repeat(1_001) }).success,
    ).toBe(false);
  });

  it("keeps key creation scopes and limits aligned with Zod", () => {
    const schema = document.components.schemas.CreateApiKeyRequest;
    const fields = schema.properties;
    expect(schema.additionalProperties).toBe(false);
    expect(fields?.name).toMatchObject({
      type: "string",
      minLength: 1,
      maxLength: 80,
    });
    expect(fields?.scopes).toMatchObject({
      type: "array",
      minItems: 1,
      maxItems: 2,
    });
    expect(fields?.scopes?.items?.enum).toEqual([...API_KEY_SCOPES]);
    expect(fields?.rate_limit_per_min).toMatchObject({
      type: "integer",
      minimum: 1,
      maximum: 1_000,
      default: 20,
    });
    expect(
      createApiKeySchema.parse({ name: "  Key  ", scopes: ["analyze:write"] }),
    ).toMatchObject({ name: "Key", rate_limit_per_min: 20 });
    expect(
      createApiKeySchema.safeParse({ name: " ", scopes: ["analyze:write"] })
        .success,
    ).toBe(false);
    expect(
      createApiKeySchema.safeParse({ name: "Key", scopes: [] }).success,
    ).toBe(false);
    expect(
      createApiKeySchema.safeParse({
        name: "Key",
        scopes: ["analyze:write"],
        rate_limit_per_min: 1_001,
      }).success,
    ).toBe(false);
  });

  it("keeps analysis result fields and verdict enums aligned with Zod", () => {
    const analysisResult = document.components.schemas.AnalysisResult;
    expect(Object.keys(analysisResult.properties ?? {}).sort()).toEqual(
      Object.keys(finalResultSchema.shape).sort(),
    );
    expect(analysisResult.properties?.verdict?.enum).toEqual(
      finalResultSchema.shape.verdict.options,
    );
    expect(analysisResult.properties?.confidence?.enum).toEqual(
      finalResultSchema.shape.confidence.options,
    );
    expect(analysisResult.properties?.manipulation_flags?.maxItems).toBe(5);
  });

  it("keeps nullable response fields portable for OpenAPI 3.1 clients", () => {
    expect(
      document.components.schemas.AnalysisRecord.properties?.source_url
        ?.anyOf,
    ).toEqual([{ type: "string", format: "uri" }, { type: "null" }]);
    expect(
      document.components.schemas.ApiKey.properties?.last_used_at?.anyOf,
    ).toEqual([{ type: "string", format: "date-time" }, { type: "null" }]);
    expect(
      document.components.schemas.AnalysesListResponse.properties?.data
        ?.properties?.nextCursor?.anyOf,
    ).toEqual([{ type: "string" }, { type: "null" }]);
  });

  it("documents UUID route parameters and rate-limit response headers", () => {
    const idSchema = document.components.schemas.AnalysisRecord.properties?.id;
    const analysisById = document.paths["/api/v1/analyses/{id}"]?.get as {
      parameters: Array<{ schema: JsonSchema }>;
      responses: Record<
        string,
        { headers?: Record<string, { $ref?: string }> }
      >;
    };
    expect(idSchema?.format).toBe("uuid");
    expect(
      analysisIdSchema.safeParse("f458377d-c39f-4a87-9ec5-5b1f43a7c5db")
        .success,
    ).toBe(true);
    expect(analysisIdSchema.safeParse("not-a-uuid").success).toBe(false);
    expect(analysisById.parameters[0]?.schema.format).toBe("uuid");
    expect(analysisById.responses["200"]?.headers).toHaveProperty(
      "X-RateLimit-Limit",
    );
    expect(analysisById.responses["200"]?.headers).toHaveProperty(
      "X-RateLimit-Remaining",
    );
    expect(analysisById.responses["200"]?.headers).toHaveProperty(
      "X-RateLimit-Reset",
    );
    const limited = document.components.schemas.ErrorResponse;
    expect(limited.properties?.error?.properties?.code?.type).toBe("string");
  });
});
