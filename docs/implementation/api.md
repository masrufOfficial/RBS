# Local API contract

Routes are relative to /api/v1. All reads require an authenticated local demo session. Protected commands derive their actor from the signed cookie. JSON POST requests include X-Rbs-Workspace with value demo. Errors for domain preconditions use HTTP problem details. The browser accesses these routes through the same-origin Next.js proxy.

| Method | Route | Contract |
| --- | --- | --- |
| POST | /demo/session | Body contains a supported role. Creates the selected local identity. |
| GET | /workspace?period=YYYY-MM-DD | Cycle register, role, periods, audit events and scoped conversation history |
| POST | /cycles | Create a month-end synthetic cycle as RBS Maker. Duplicate periods return 409. |
| GET | /ai/knowledge/documents | Indexed review references and source digests |
| GET | /ai/knowledge/search | Search reference passages with q and optional document |
| GET | /openapi/v1.json | Generated OpenAPI description |
| GET | /cycles | Registered fixture periods and return counts |
| GET | /templates | Registry with provisional layouts |
| GET | /templates/{id} | Template metadata and original field-level evidence |
| GET | /mappings | Optional search, id, status, offset. Returns up to 25 records and match count. |
| POST | /runs/1264/actions | Period, expected version, action, optional value. Validates role, state and prerequisites. |
| GET | /runs/1264/rows?period=… | Ordered headers, frozen results, configuration and hash |
| GET | /runs/1264/manifest?period=… | Rule fixture, approval evidence, source snapshot and reconciliation |
| GET | /jobs?period=… | Worker activity recorded for a cycle |
| GET | /exports/1264?period=… | Sealed CSV bytes for Compliance |
| POST | /ai/messages | Period, text, optional template id. Returns recorded tools, results, sources and answer. |

The run command accepts input, verify, run, review, approve, reject, export, or archive. Input supplies a synthetic score. Run accepts Standard, Missing source key, or Reconciliation variance. Archive records a synthetic receipt. Stale versions and invalid transitions return 409. Missing roles return 403. Invalid field values return 422.

Queued work is persisted with its audit event and revision before the response. The frontend polls during processing. Repeating a mutation with a consumed version cannot execute it twice.

