# Implementation baseline

## Delivery sequence

1. **Source discovery**. Reconcile all workbook detail and COA records and separately enumerate interbank exposure types. Preserve source row, notes, field order, and upload membership.
2. **Foundation**. Implement the cycle registry, local identity adapter, versioned API, SQLite transactions, application shell and durable audit trail.
3. **Past Due pilot**. Collect the departmental score, review the input independently, execute the bounded synthetic snapshot and deterministic transformation, validate, independently approve, seal and archive.
4. **Shared modules**. Extend from this pilot only after field semantics, reference codes, calendars, Basel rules and official layouts are approved.
5. **Production engineering**. Integrate Oracle, SSO, bank-private artifact storage, monitoring, accepted file fixtures and UAT.

## Deployment and trust boundaries

```mermaid
flowchart LR
    U[Demo user] --> W[Next.js on loopback]
    W --> A[ASP.NET Core API]
    A --> S[(Local SQLite)]
    A --> C[Read-only mapping catalogue]
    A --> T[Registered read tools]
    T --> C
    K[Separate worker] --> S
    K --> F[Synthetic source fixture]
```

The bank deployment design requires an internal reverse proxy with TLS, bank identity services, an isolated reporting schema, and an approved read-only Oracle extraction principal. Production connectivity and credentials are absent.

## Data flow

```mermaid
flowchart LR
    X[Mapping workbook] --> I[Ordinal and count validation]
    I --> M[Versioned mapping evidence]
    D[Credit Risk] --> V[Verified input]
    F[Fixture] --> P[Run snapshot]
    V --> R[30-field transformation]
    P --> R
    M --> R
    R --> C[Shape and control total checks]
    C --> B[Blocking issue]
    C --> H[Maker review and checker decision]
    H --> E[Sealed synthetic CSV and receipt]
```

## Runtime data dictionary

| Entity | Key | Content |
| --- | --- | --- |
| run | Period and template ID | Current state, version, verified input, snapshot, rows, approval binding, bytes and receipt |
| revision | Period, template ID and version | Immutable transition payload with a foreign key to the run |
| audit | Sequence | Actor, period, template, event and timestamp |
| chat | Sequence | Demo identity, cycle, question, recorded tools, evidence and answer |
| catalogue | SHA-256 of workbook | 13 templates and 15 proposed layout memberships. Detail records and aggregate line items retain distinct kinds. |
| exposure definitions | Workbook row | 25 interbank exposure types excluded from 641 assessed items |

```mermaid
erDiagram
    RUN ||--o{ REVISION : preserves
    RUN { string period PK int id PK string payload }
    REVISION { string period FK int id FK int version PK string payload }
    AUDIT { int seq PK string payload }
    CHAT { int seq PK string payload }
```

## Identity and approval policy

| Demo identity | Permitted mutation |
| --- | --- |
| Credit Risk Maker | Supply synthetic score for a blocked pilot |
| Credit Risk Checker | Verify the score |
| RBS Maker | Queue the verified pilot and submit the validated result for review |
| RBS Checker | Approve or reject an in-review revision |
| Compliance | Seal approved bytes, retrieve the export and record a receipt |

All demo roles can inspect synthetic cycle data. Conversation reads are scoped to the selected identity and period. Application permissions are enforced on the server. Local persona selection is intentionally a test harness. Production requires actual identities, departmental scopes and separation-of-duty enforcement by person.

## Execution and agent evidence

```mermaid
sequenceDiagram
    participant M as Maker
    participant A as API
    participant D as SQLite
    participant W as Worker
    participant C as Checker
    M->>A: Queue verified input with expected version
    A->>D: Commit queued state, revision and event
    W->>D: Read queued run under write transaction
    W->>D: Commit snapshot, rows, checks and revision
    M->>A: Submit validated result
    C->>A: Decide current revision
    A->>D: Bind approval to manifest and result hash
```

```mermaid
sequenceDiagram
    participant U as User
    participant A as Local orchestrator
    participant T as Read tools
    participant S as Evidence store
    U->>A: Assess readiness for current cycle
    A->>T: Read cycle statuses
    T-->>A: Grouped results
    A->>T: Retrieve blocking issues
    T-->>A: Report IDs and blocking reasons
    A->>S: Commit tool results and audit event
    A-->>U: Summary and evidence
```

## Operations and release gates

Stop the API and worker before copying the SQLite store. Preserve the matching catalogue, build version and fixture. Start both processes with the same database path. Queued runs survive restart. Validation failures retain their rows and reason. Retrying creates another revision. Investigate from Job monitor, Run evidence and Audit trail.

The local agent provider uses bounded deterministic tools. An external model provider, approved-document RAG, multi-user SSO, Oracle PL/SQL, DBMS_SCHEDULER, general department workspaces, signed regulatory configurations, automatic downstream supersession, and certified regulatory exports remain open. The traceability matrix carries pending acceptance for unverified requirements.

Review the Q01–Q10 decision register. Before private deployment, demonstrate least-privilege access, department isolation, malware scanning, encryption, log retention, independent approval, data recovery, monitoring, load performance, accessibility and disaster recovery. Validate signed control totals and byte-identical official samples. Complete bank-approved parallel reporting and UAT.

