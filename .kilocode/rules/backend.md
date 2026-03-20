
# API Design Rules for AI Agents — Advanced Edition (rules-advanced.md)

Design RESTful APIs as a **predictable contract**. The following Do's and Don'ts are written for an AI Agent that proposes, reviews, or generates REST APIs. Each rule includes concrete, copy‑pasteable examples.

---

## ✅ DO's

### 1) Use **Resource-Based URLs** & Clear Relationships
**Do**
- Use **plural nouns** for collections: `/users`, `/orders`.
- Use **stable identifiers**: `/users/{userId}` (prefer UUIDs).
- Model relationships with **subresources** or **filter params** (keep nesting ≤ 2 levels).
- Provide **links** to related resources when helpful.

**Examples**
**Good**
```
GET /users
GET /users/{id}
GET /users/{id}/orders               # subresource
GET /orders?userId={id}              # filter alternative
```
**Bad**
```
GET /getUsers
POST /createUser
GET /ordersByUser/{id}
```

### 1.1) Use **Resource-Based URLs** & Clear Relationships
**Do**
- Use **Documentation route** for documentation on how to consume the api: `/docs`.
- Provide **Detailed Instructions** on how to consume apis, how apis expect parameters and how responses is sent and be expected.

---

### 2) Choose the Right **HTTP Methods** & Ensure **Idempotency**
**Do**
- `GET` (safe, idempotent) → retrieve.
- `POST` → create or non-idempotent operations.
- `PUT` (idempotent) → full replacement.
- `PATCH` → partial update (JSON Merge Patch or JSON Patch).
- `DELETE` (idempotent) → delete.
- Provide **Idempotency-Key** for retried POSTs.

**Examples**
**Good (PUT vs PATCH)**
```http
PUT /users/123
Content-Type: application/json
{
  "name": "Ana", "email": "ana@example.com", "role": "admin"
}
```
```http
PATCH /users/123
Content-Type: application/merge-patch+json
{
  "role": "editor"
}
```
**Idempotent POST with retry**
```http
POST /payments
Idempotency-Key: 8f6c2d5e-... 
Content-Type: application/json
{
  "amount": 1599, "currency": "USD", "source": "tok_abc"
}
```

---

### 3) Return **Correct HTTP Status Codes** & Helpful Headers
**Do**
- `200 OK` for successful reads.
- `201 Created` + `Location` header for new resources.
- `202 Accepted` for async jobs.
- `204 No Content` for successful operations with no body.
- `400/401/403/404/409/415/422/429/500/503` as appropriate.
- Use `Retry-After` with `429` or `503`.

**Examples**
**Created**
```http
HTTP/1.1 201 Created
Location: /users/123
Content-Type: application/json
{
  "id": "123", "name": "Ana"
}
```
**Too Many Requests**
```http
HTTP/1.1 429 Too Many Requests
Retry-After: 60
Content-Type: application/json
{
  "error": {"code": "rate_limited", "message": "Try again in 60s"}
}
```

---

### 4) Keep **JSON Consistency** (naming, types, timestamps)
**Do**
- Pick **camelCase** *or* **snake_case** and use it everywhere.
- Use **ISO 8601 UTC** timestamps: `2026-03-11T21:17:00Z`.
- Distinguish **null vs missing** (don’t invent fields with nulls when absent).
- Use **booleans** for flags (`isActive`), **enums** as strings (`status: "active"`).
- Use **integers** for counts, **strings** for money if precision matters (or decimal type in schema).

**Examples**
**Good**
```json
{
  "id": "2c0e...",
  "userName": "hugo",
  "createdAt": "2026-03-11T21:17:00Z",
  "isActive": true,
  "status": "active"
}
```
**Bad**
```json
{ "username": "hugo", "Created_at": "11/03/26", "is_active": "yes" }
```

---

### 5) Implement **Versioning** & a **Deprecation Policy**
**Do**
- Use URI versioning: `/api/v1/...`, `/api/v2/...`.
- Make **additive** changes in-place; use new versions for breaking changes.
- Communicate deprecations with headers: `Deprecation`, `Sunset`, `Link` (rel="deprecation").

**Examples**
**Calling a v1 endpoint**
```
GET /api/v1/users/123
Accept: application/json
```
**Deprecation headers**
```http
Deprecation: true
Sunset: Wed, 01 Jul 2026 00:00:00 GMT
Link: <https://api.example.com/docs/v1#deprecations>; rel="deprecation"
```

---

### 6) Provide **Pagination** (offset or cursor) with metadata
**Do**
- For small datasets: **offset** (`page`, `limit`).
- For large/real-time lists: **cursor-based** (`cursor`, `limit`).
- Include `meta` and navigation links.

**Examples (Offset)**
```
GET /users?page=2&limit=20
```
Response
```json
{
  "data": [/* 20 users */],
  "meta": {"page": 2, "limit": 20, "total": 983},
  "links": {
    "self": "/users?page=2&limit=20",
    "next": "/users?page=3&limit=20",
    "prev": "/users?page=1&limit=20"
  }
}
```
**Examples (Cursor)**
```
GET /events?limit=50&cursor=eyJpZCI6ICIxMjM0In0=
```
Response
```json
{
  "data": [/* 50 events */],
  "meta": {"limit": 50},
  "links": {"next": "/events?limit=50&cursor=eyJpZCI6ICI1Njc4In0="}
}
```

---

### 7) Support **Filtering, Sorting, Searching & Sparse Fieldsets**
**Do**
- Filters as query params: `?status=active&role=admin`.
- Sorting with `sort` (prefix `-` for desc): `?sort=-createdAt,name`.
- Searching with `q` (or domain-specific).
- **Sparse fieldsets** with `fields`: `?fields=id,name,email`.
- **Expansion** with `include`: `?include=manager,teams`.

**Examples**
```
GET /users?status=active&sort=-createdAt&fields=id,name,email&include=manager
```

---

### 8) Separate **Authentication** (who) from **Authorization** (what)
**Do**
- Send credentials in `Authorization` header (never in URL).
- Use OAuth2/JWT with **scopes/roles**; validate expiration, issuer, audience.
- Return `401` when unauthenticated; `403` when authenticated but not allowed.

**Examples**
```http
GET /reports
Authorization: Bearer eyJhbGciOiJIUzI1...
```
**Unauthorized**
```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer realm="api", error="invalid_token"
```
**Forbidden**
```http
HTTP/1.1 403 Forbidden
Content-Type: application/json
{ "error": {"code": "forbidden", "message": "Missing scope: reports:read"} }
```

---

### 9) Use a **Predictable Error Envelope**
**Do**
- Standardize error schema:
  - `code` (short, stable, machine-readable string)
  - `message` (human-readable, safe)
  - `httpStatus` (int)
  - `correlationId` (for support)
  - `details` (array of objects)
  - `fields` (per-field validation errors)
  - `docUrl` (learn more)

**Examples**
**Validation error (422)**
```json
{
  "error": {
    "code": "validation_failed",
    "message": "One or more fields are invalid.",
    "httpStatus": 422,
    "correlationId": "req_7b3f...",
    "fields": {
      "email": ["must be a valid email"],
      "password": ["must be at least 12 characters"]
    },
    "docUrl": "https://api.example.com/docs/errors#validation_failed"
  }
}
```
**Not found (404)**
```json
{ "error": { "code": "user_not_found", "message": "User not found", "httpStatus": 404 } }
```

---

### 10) Enforce **Security Best Practices**
**Do**
- **HTTPS only**; reject cleartext.
- Validate and sanitize all inputs; enforce size limits.
- Implement **rate limiting** & **abuse detection**.
- Avoid exposing secrets/internal IDs; consider surrogate keys.
- For cookie-based auth, protect with **SameSite/HttpOnly/Secure** and **CSRF**.
- For file uploads: `multipart/form-data`, set max size, virus-scan, restrict MIME types.

**Examples**
**Rate limit headers**
```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 997
X-RateLimit-Reset: 1710192000
```
**Rejecting HTTP**
```http
HTTP/1.1 400 Bad Request
{ "error": {"code": "insecure_transport", "message": "Use HTTPS"} }
```

---

### 11) Support **Caching** & **Concurrency Control**
**Do**
- Use **ETag/If-None-Match** for GET (304 when unchanged).
- Use **If-Match** for safe updates (prevent lost writes).
- Use `Cache-Control` and `Expires` appropriately.

**Examples**
**Conditional GET**
```http
GET /users/123
If-None-Match: "e1a9d-abc"
```
Response (not modified)
```http
HTTP/1.1 304 Not Modified
ETag: "e1a9d-abc"
```
**Optimistic locking**
```http
PATCH /users/123
If-Match: "e1a9d-abc"
Content-Type: application/merge-patch+json
{ "name": "Ana" }
```

---

### 12) Use **Content Negotiation** Correctly
**Do**
- Send/require `Content-Type: application/json` for JSON requests.
- Respect `Accept` header (return `406 Not Acceptable` if unsupported).
- Optionally use vendor media types for advanced versioning.

**Examples**
```http
GET /reports
Accept: application/json
```
Unsupported media type
```http
HTTP/1.1 415 Unsupported Media Type
{ "error": {"code": "unsupported_media_type"} }
```

---

### 13) Build for **Observability** (Tracing, Logging, Metrics)
**Do**
- Include a **Correlation ID** (`X-Request-Id`) in requests/responses.
- Support **W3C Trace Context**: `traceparent`/`tracestate`.
- Log **structured JSON** with key fields (method, path, userId, duration, status).

**Examples**
```http
X-Request-Id: req_7b3f...
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-00
```

---

### 14) Ship **Documentation & Schemas**
**Do**
- Maintain **OpenAPI 3.1** with examples and error schemas.
- Provide **mock servers** and **SDKs**.
- Publish **changelogs** and **migration guides** for new versions.

**Example (OpenAPI snippet)**
```yaml
openapi: 3.1.0
paths:
  /users:
    get:
      summary: List users
      parameters:
        - name: page
          in: query
          schema: { type: integer, minimum: 1 }
        - name: limit
          in: query
          schema: { type: integer, minimum: 1, maximum: 100 }
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserList'
components:
  schemas:
    UserList:
      type: object
      properties:
        data:
          type: array
          items: { $ref: '#/components/schemas/User' }
        meta:
          type: object
          properties:
            page: { type: integer }
            total: { type: integer }
    User:
      type: object
      required: [id, userName, createdAt]
      properties:
        id: { type: string, format: uuid }
        userName: { type: string }
        createdAt: { type: string, format: date-time }
```

---

### 15) Test for **Backward Compatibility**
**Do**
- Add **contract tests** for clients.
- Use **canary/shadow** deployments to detect breakage.
- Avoid removing fields; deprecate first and provide migration paths.

**Example**
- Adding a new optional response field = **non-breaking**.
- Renaming a field or changing type = **breaking** → requires `/v2`.

---

### 16) Design **Webhooks** (if applicable)
**Do**
- Deliver events with **signed payloads** and **retries with backoff**.
- Require **2xx** ack; otherwise retry.
- Support **idempotency** with an event `id`.

**Examples**
**Webhook delivery**
```http
POST https://client.example.com/hooks
User-Agent: Example-Hook/1.0
Content-Type: application/json
X-Signature-256: sha256=9c1c8b...
X-Event-Id: evt_abc123
{
  "type": "user.created",
  "data": { "id": "123", "userName": "hugo" },
  "createdAt": "2026-03-11T21:17:00Z"
}
```

---

## ❌ DON'Ts

1) **Don’t** put verbs in URLs (`/getUsers`, `/createUser`).
2) **Don’t** always return `200` with an error body.
3) **Don’t** mix naming styles (`userName` vs `username` vs `user_name`).
4) **Don’t** release breaking changes without versioning & deprecation.
5) **Don’t** return unpaginated large collections.
6) **Don’t** mix authentication with authorization logic.
7) **Don’t** emit vague errors (e.g., "Something went wrong").
8) **Don’t** expose secrets, internal IDs, or stack traces.
9) **Don’t** ignore caching, ETags, or concurrency control.
10) **Don’t** bypass `Content-Type`/`Accept` validation.
11) **Don’t** accept credentials in URLs or logs.
12) **Don’t** design responses as a mirror of DB tables; design for client use.

---

## 🧰 Ready‑to‑Copy Templates

**Standard Error (JSON)**
```json
{
  "error": {
    "code": "<string>",
    "message": "<human readable>",
    "httpStatus": <int>,
    "correlationId": "<req_id>",
    "details": [ { "reason": "<string>", "target": "<context>" } ],
    "fields": { "fieldName": ["<issue>"] },
    "docUrl": "https://api.example.com/docs/errors#<code>"
  }
}
```

**201 Created with Location**
```http
HTTP/1.1 201 Created
Location: /resources/{id}
Content-Type: application/json
{ "id": "{id}", ... }
```

**202 Accepted (Async Job)**
```http
HTTP/1.1 202 Accepted
Location: /jobs/{jobId}
Retry-After: 10
Content-Type: application/json
{ "jobId": "{jobId}", "status": "pending" }
```

**Offset Pagination Response**
```json
{
  "data": [ /* items */ ],
  "meta": { "page": 1, "limit": 20, "total": 987 },
  "links": {
    "self": "/items?page=1&limit=20",
    "next": "/items?page=2&limit=20",
    "prev": null
  }
}
```

**Cursor Pagination Response**
```json
{
  "data": [ /* items */ ],
  "meta": { "limit": 50 },
  "links": { "next": "/items?limit=50&cursor=abc..." }
}
```

**PATCH (JSON Merge Patch)**
```http
PATCH /resources/123
Content-Type: application/merge-patch+json
{ "displayName": "New name" }
```

**Rate Limiting Headers**
```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 997
X-RateLimit-Reset: 1710192000
```

**Deprecation Headers**
```http
Deprecation: true
Sunset: Wed, 01 Jul 2026 00:00:00 GMT
Link: <https://api.example.com/changelog#v1-sunset>; rel="deprecation"
```

---

## ✅ AI Agent Implementation Checklist
- [ ] Resource URLs are nouns, pluralized; relationships modelled clearly.
- [ ] Methods map to intent; POSTs support Idempotency-Key when needed.
- [ ] Status codes & headers match scenario (201+Location, 202, 204, 4xx, 5xx).
- [ ] JSON naming, types, timestamps, null/missing rules are consistent.
- [ ] Versioning present; breaking changes isolated to `/v{n}`; deprecation headers used.
- [ ] Pagination implemented with metadata and navigation links.
- [ ] Filtering, sorting, search, fields, include supported where relevant.
- [ ] AuthN/AuthZ separated; scopes/roles enforced; 401 vs 403 used correctly.
- [ ] Error envelope standardized; includes correlationId and docUrl.
- [ ] Security controls (TLS, validation, limits, rate-limiting, CSRF/CORS, uploads).
- [ ] Caching via ETag/If-*; concurrency via If-Match.
- [ ] Content negotiation enforced; 415/406 if violated.
- [ ] Observability headers and structured logs in place.
- [ ] Documentation (OpenAPI 3.1), examples, changelog, migration guides.
- [ ] Backward compatibility tests and safe rollout strategy.
- [ ] Webhook signing, retries, and idempotency (if using webhooks).

---

**Use these rules as a default baseline. When domain or organization standards exist, align to them first and only deviate with explicit justification and documentation.**
