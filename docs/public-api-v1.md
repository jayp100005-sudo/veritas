# Veritas public API v1

The public API is available at `/api/v1`. Successful responses use
`{ "data": ..., "request_id": "..." }`; failures use
`{ "error": { "code": "...", "message": "..." }, "request_id": "..." }`.
Every response includes `X-Request-Id`. API results are AI-assisted assessments,
not absolute truth.

## API keys

Sign in to Veritas and create a key with `POST /api/v1/keys`:

```http
POST /api/v1/keys
Content-Type: application/json

{"name":"My integration","scopes":["analyze:write","analyses:read"]}
```

The full `vrt_live_` key is returned once. Store it securely; Veritas stores only
its SHA-256 hash and a short display prefix. Authenticated users can list their
key metadata at `GET /api/v1/keys` and revoke one with
`DELETE /api/v1/keys/{id}`. Revocation is immediate.

Send a key with `Authorization: Bearer <key>` or `X-API-Key: <key>`. The
`analyze:write` scope is required for analysis and `analyses:read` for reads.
Keys default to 20 requests per rolling minute. Responses include
`X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` (Unix
seconds). A 429 response also includes `Retry-After` (seconds).

## Endpoints

### `POST /api/v1/analyze`

Requires `analyze:write`. Supply article text, a public article URL, or both.

```json
{"text":"A factual claim to assess."}
```

Returns `201` with the analysis ID, structured result, and creation time. When
both inputs are supplied, the supplied text is analyzed and the URL is retained
as the source URL. URL-only requests are subject to public-address SSRF checks.

### `GET /api/v1/analyses?limit=20&cursor=...`

Requires `analyses:read`. `limit` is 1–100. The response includes `items` and a
nullable `next_cursor`; pass that cursor to fetch the next page. Results are
limited to the API key owner.

### `GET /api/v1/analyses/{id}`

Requires `analyses:read`. Returns `404` when the analysis does not exist or
belongs to another user.

### `GET /api/v1/health`

No authentication required. Returns service health and API version only; it
does not expose provider or database details.

## CORS

Browser origins are allowed only when they match the origin configured by
`APP_URL`. Server-to-server requests do not require CORS.
