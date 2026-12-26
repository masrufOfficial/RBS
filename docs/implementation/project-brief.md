
# PROJECT: AGENTIC AI-POWERED RBS REPORTING PLATFORM

## 1. YOUR ROLE

Act as a senior enterprise software architect, full-stack software engineer, Oracle database engineer, banking regulatory reporting specialist, Agentic AI engineer, DevSecOps engineer, QA engineer, and professional UI/UX designer.

Your responsibility is to design and develop a complete, scalable, secure, maintainable and intelligent Risk Based Supervision (RBS) Regulatory Reporting Platform.

The system will operate within a bank's private infrastructure and integrate with its existing ULTIMUS Oracle Core Banking System.

This must be a functional enterprise software application, not merely a dashboard prototype.

---

## 2. SOURCE DOCUMENTS

Before writing any implementation code, thoroughly inspect:

1. docs/references/RBS_Implementation_Plan.pdf
2. docs/references/RBS_Template_Data_Mapping_Final.xlsx
3. docs/references/RBS_Developer_System_Blueprint.docx

The Word document contains the SRS, system architecture, Level 0 and Level 1 DFDs, database design, API specifications, security requirements, reporting dependencies and implementation roadmap.

The Excel workbook is the primary field-level data mapping reference.

Distinguish between:

- S: Explicit source requirements
- P: Proposed engineering decisions
- Q: Open questions requiring bank or regulatory confirmation

Never invent regulatory requirements, database columns, calculations, reporting codes or official CSV formats.

If any source documents are unavailable, report the missing documents and proceed only with the infrastructure that can safely be developed.

Create a requirements traceability matrix connecting every requirement to its source document, implementation module, test case and completion status.

---

## 3. PROJECT OBJECTIVE

Develop a centralized intelligent platform that allows authorized bank employees to:

- Manage regulatory reporting cycles.
- Extract reporting-date data from the existing CBS.
- Process data from loans, deposits, treasury and other banking modules.
- Manage field mappings and Bangladesh Bank reference codes.
- Configure GL-to-RBS mappings.
- Apply approved Basel calculation rules.
- Collect missing data from responsible departments.
- Run regulatory reporting procedures.
- Validate and reconcile financial results.
- Identify data anomalies and reporting issues.
- Review and approve regulatory reports.
- Generate Bangladesh Bank-compatible CSV files.
- Maintain immutable reporting history.
- Monitor processing jobs in real time.
- Interact with an intelligent AI copilot.
- Execute controlled multi-step agentic workflows.

The platform must reduce operational complexity while maintaining financial correctness, security, transparency and accountability.

---

## 4. FUNDAMENTAL SOFTWARE ARCHITECTURE

Follow established enterprise software architecture principles:

- Clean Architecture
- Modular Monolith Architecture
- Domain-Driven Design
- SOLID principles
- Separation of concerns
- Dependency inversion
- Hexagonal Architecture for external integrations
- Repository and service patterns where appropriate
- Metadata-driven regulatory reporting
- Asynchronous background job processing
- Deterministic workflow state machines
- Transactional outbox for reliable job and event handling
- Human-in-the-loop Agentic AI Architecture
- Secure-by-design and privacy-by-design principles

Avoid unnecessary microservices at the initial development stage.

Use a modular monolith with a separate background worker.

Maintain clear module boundaries so that individual modules can become independent services in the future if operational requirements justify it.

Use CQRS-style separation where useful for reporting-intensive read operations, without introducing unnecessary event-sourcing complexity.

### Backend architectural layers

Domain:
- Business entities
- Value objects
- Regulatory reporting invariants
- Approval policies
- Domain events
- Workflow state transitions

Application:
- Use cases
- Application services
- Commands and queries
- DTOs
- Authorization policies
- Input validation
- Interfaces and contracts

Infrastructure:
- Oracle database integration
- PL/SQL execution
- File storage
- Scheduler integration
- AI provider integration
- Authentication integration
- Logging and monitoring

Presentation:
- REST API
- OpenAPI documentation
- Next.js frontend
- Real-time status streaming

The domain and application layers must not depend directly on infrastructure implementations.

---

## 5. TECHNOLOGY STACK

Frontend:

- Next.js
- React
- TypeScript with strict mode
- Tailwind CSS
- shadcn/ui or an equivalent accessible component foundation
- Lucide icons
- TanStack Query for API/server state
- TanStack Table for advanced data grids
- React Hook Form
- Zod
- Recharts or Apache ECharts for data visualization
- Framer Motion or equivalent for subtle transitions

Backend:

- ASP.NET Core Web API
- C#
- Bank-supported Oracle database driver
- Strongly typed application contracts
- OpenAPI / Swagger
- Background worker services
- Structured logging
- Health checks

Database:

- Oracle Database for production
- Oracle PL/SQL for deterministic regulatory calculations
- Dedicated RBS reporting schema
- Read-only integration with ULTIMUS CBS
- Version-controlled database migrations

Background processing:

- Durable database-backed job queue
- Oracle DBMS_SCHEDULER as the scheduling authority in production, subject to DBA approval
- Job leases
- Controlled retries
- Idempotency
- Recovery checkpoints

Agentic AI:

- Provider-independent AI gateway
- Local model support through Ollama or an approved internal model endpoint
- Optional bank-approved enterprise model endpoints
- Tool-calling agent runtime
- Retrieval-Augmented Generation (RAG)
- Persistent workflow state
- Structured model outputs
- Human approval checkpoints

Prefer a simple controlled agent orchestrator before introducing a complex multi-agent framework.

Deployment:

- Bank-private infrastructure
- Docker-based local development where supported
- Reverse proxy
- TLS
- Internal authentication
- Private artifact storage
- Restricted network access

Select compatible, supported dependency versions and document the versions chosen.

Do not assume that external internet access is available in the production environment.

---

## 6. PROJECT STRUCTURE

Maintain a clean monorepo structure.

rbs-platform/
    apps/
        web/
        api/
        worker/
    src/
        Rbs.Domain/
        Rbs.Application/
        Rbs.Infrastructure/
        Rbs.Contracts/
        Rbs.Reporting/
        Rbs.Agentic/
    packages/
        ui/
        api-client/
        shared-types/
    db/
        migrations/
        packages/
        views/
        procedures/
        reference-data/
    config/
        templates/
        mappings/
        validation/
        agent-tools/
    fixtures/
        synthetic/
        golden-files/
    tests/
        unit/
        integration/
        security/
        e2e/
        agent-evals/
    docs/
        references/
        architecture/
        api/
        decisions/
        implementation/
        testing/
    ops/
        docker/
        scripts/
        monitoring/
    README.md
    AGENTS.md
    .env.example
    docker-compose.yml

Adapt the structure where required by the existing repository.

Do not create redundant folders or duplicate business logic.

---

## 7. REGULATORY REPORTING SCOPE

The source assessment identifies:

- 13 regulatory returns
- 15 quarter-end upload files
- 641 mapped data items
- 396 aggregate COA line items
- 245 detail fields
- 25 interbank exposure types assessed separately
- 62 identified CBS source tables
- 434 potentially producible data items
- 65 partially available items
- 26 likely-nil items requiring confirmation
- 116 unavailable items

These are source assessment statistics, not actual live system completion metrics.

Implement the following return catalogue:

ID     REPORT                        CYCLE     DUE DAY
1258   Deposit Concentration         Monthly   10th
1262   Investment Bond/CP            Quarterly 10th
1263   List of Shareholders          Quarterly 12th
1242   RBS Main Monthly              Monthly   15th
1266   Interbank Matrix              Monthly   15th
1264   Past Due Loans                Quarterly 20th
1268   Defaulters Concentration      Quarterly 20th
1252   RBS Main Quarterly            Quarterly 20th
1260   All Claims                    Quarterly 30th
1261   ECAI Ratings                  Quarterly 30th
1257   Borrowers Concentration       Quarterly 30th
1259   Subsidiary Information        Quarterly 30th
1270   RBS Summary                   Quarterly 30th

Borrowers and Defaulters Concentration each require two upload files.

Treat reporting frequencies, deadlines, holiday adjustments and template header discrepancies as versioned configuration requiring confirmation before production release.

Create an independent report handler for each return, with a common interface and reusable reporting capabilities.

---

## 8. DATA PROCESSING ARCHITECTURE

Implement four separate processing layers.

PRIM — Primary Extraction:
- Extract data using approved read-only CBS views.
- Apply reporting-date filters.
- Store immutable source snapshots.
- Capture row counts and source control totals.
- Record source version, timestamp and lineage.
- Avoid unbounded CBS queries.

MAIN — Transformation:
- Apply approved mapping rules.
- Perform deterministic joins.
- Map internal codes to approved regulatory codes.
- Apply approved financial calculations.
- Resolve approved departmental inputs.
- Record calculation provenance.

VALID — Validation:
- Validate data types and required fields.
- Validate reference codes.
- Reconcile financial totals.
- Detect duplicate reporting keys.
- Validate cross-return dependencies.
- Identify errors, warnings and unresolved inputs.
- Prevent approval when blocking issues exist.

ARCHIVE — Historical Preservation:
- Preserve approved reporting revisions.
- Record configuration and input versions.
- Archive generated CSV files.
- Preserve approval records.
- Store submission receipts.
- Support historical reproducibility and controlled resubmission.

Never overwrite approved historical results.

Every output must be traceable to its original source or approved manual input.

---

## 9. METADATA-DRIVEN REPORTING ENGINE

Avoid hardcoding the entire system around 13 separate pages or procedures.

Build a common reporting engine that uses version-controlled metadata.

Each report definition should contain:

- Template ID
- Report name
- Reporting frequency
- Due-date rules
- Template version
- Output file definitions
- Field definitions
- Exact output headers
- Field order
- Data type
- Numeric scale
- Business meaning
- Source table and column
- Mapping method
- Responsible department
- Validation rules
- Calculation rule reference
- Upstream dependencies
- Manual input requirements
- Approval requirements

Support two main report types:

1. Detail-based reports
2. Aggregate COA-based reports

COA items must be represented as financial line items, not incorrectly treated as separate CSV columns.

Import the mapping workbook programmatically.

Validate:

- All 13 return IDs
- 641 assessed items
- 396 aggregate line items
- 25 separate interbank exposure types
- Exact field names
- Original field order
- Upload sheet membership
- Source availability status

Preserve workbook source row references and notes.

Treat imported mapping text as evidence and metadata, never executable SQL.

---

## 10. CORE DATABASE MODULES

Implement database entities consistent with the supplied blueprint.

Configuration:

- RBS_TEMPLATE
- RBS_TEMPLATE_VER
- RBS_FILE_DEF
- RBS_FIELD_DEF
- RBS_MAP_ITEM
- RBS_COA_DEF
- RBS_CONFIG_SET
- RBS_CODE_MAP
- RBS_GL_MAP
- RBS_RW_RULE
- RBS_CCF_RULE
- RBS_HAIRCUT_RULE
- RBS_PARAM
- RBS_CALENDAR

Runtime:

- RBS_CYCLE
- RBS_CYCLE_RETURN
- RBS_RUN
- RBS_DEPENDENCY
- RBS_SNAPSHOT
- RBS_SOURCE_MANIFEST
- RBS_JOB

Department data:

- RBS_INPUT_TASK
- RBS_INPUT_REV
- RBS_INPUT_SET
- RBS_INPUT_SET_MEMBER

Validation and evidence:

- RBS_ISSUE
- RBS_RECON
- RBS_APPROVAL
- RBS_AUDIT_EVENT
- RBS_BUNDLE
- RBS_EXPORT
- RBS_SUBMISSION

Add appropriate agentic AI entities for:

- Conversations
- Messages
- Agent runs
- Agent execution steps
- Tool invocation records
- Proposed actions
- Human approval requests
- Knowledge document versions
- Source citations

Use foreign keys, unique constraints, appropriate indexes and transaction boundaries.

Use fixed-precision financial data types.

Do not use floating-point arithmetic for financial amounts.

Do not store sensitive banking payloads unnecessarily in AI conversation or tool logs.

---

## 11. REGULATORY DEPENDENCY MANAGEMENT

Build a directed acyclic graph for inter-report dependencies.

The system must understand which report requires data from another report.

Critical dependencies:

- Approved minimum Basel rules must exist before Past Due and All Claims are finalized.
- All Claims must be approved and version-pinned before ECAI generation.
- Monthly Main and Quarterly Main, along with applicable capital and risk inputs, must be ready before RBS Summary.
- Borrower and Defaulter paired files must remain consistent.
- Required departmental data must be independently approved before final report execution.

Implement a visual dependency graph.

Users must be able to click any node to see:

- Report status
- Prerequisites
- Missing inputs
- Upstream reports
- Downstream reports
- Reporting period
- Approved revision
- Blocking reasons

If an upstream approved revision is superseded, mark affected downstream results stale and prevent their use for new submission.

---

## 12. AGENTIC AI ARCHITECTURE

AI support is a major feature of this platform.

Build a controlled agentic system, not just a chatbot that generates text.

The agent runtime should follow this lifecycle:

1. Understand the user objective.
2. Identify the relevant report and reporting period.
3. Retrieve authorized business context.
4. Generate a structured execution plan.
5. Select appropriate registered tools.
6. Validate user permissions.
7. Execute authorized read-only tools.
8. Observe actual tool results.
9. Update the plan when necessary.
10. Request human approval before permitted state-changing actions.
11. Execute approved actions through the normal application API.
12. Verify the resulting system state.
13. Generate a concise explanation with evidence.
14. Record execution history and audit events.

Use bounded steps, timeouts, cancellation, tool schemas and controlled retries.

Do not give the model unrestricted access to:

- Shell commands
- Arbitrary SQL execution
- Database credentials
- Production systems
- Network requests
- Unrestricted file access
- Administrative actions

The AI must use approved tools with authenticated application-layer authorization.

The agent identity must never exceed the authenticated user's permissions.

---

## 13. SPECIALIZED AI AGENTS

Implement specialized agent capabilities under a central supervisor or orchestrator.

### 13.1 RBS Supervisor Agent

Responsibilities:

- Understand user requests.
- Identify appropriate specialist capabilities.
- Coordinate multi-step workflows.
- Track dependencies.
- Present execution plans.
- Report blockers.
- Manage approval checkpoints.

### 13.2 Data Mapping Agent

Responsibilities:

- Explain workbook mappings.
- Identify unmapped data items.
- Suggest possible CBS source mappings.
- Compare approved schema metadata.
- Identify ambiguous fields.
- Draft mapping proposals.

It must never activate a mapping automatically.

### 13.3 Data Quality Agent

Responsibilities:

- Investigate validation errors.
- Identify missing fields.
- Detect duplicate keys.
- Explain data inconsistencies.
- Highlight potentially incorrect joins.
- Recommend correction steps.

It must not silently modify financial data.

### 13.4 Regulatory Knowledge Agent

Responsibilities:

- Answer questions using approved reference documents.
- Retrieve documented reporting procedures.
- Explain terminology.
- Cite document names, pages, worksheet references and versions.
- Highlight conflicting or unavailable guidance.

It must explicitly state when the available documents do not support an answer.

### 13.5 Reporting Operations Agent

Responsibilities:

- Check reporting status.
- Inspect processing jobs.
- Identify overdue tasks.
- Prepare report run requests.
- Identify required input approvals.
- Recommend the correct execution sequence.

Eligible actions may execute only after human confirmation.

### 13.6 Reconciliation Agent

Responsibilities:

- Analyze deterministic reconciliation results.
- Explain reported differences.
- Compare current and previous reporting periods.
- Identify affected financial categories.
- Produce investigation suggestions.

All numeric comparisons should be computed by trusted application services, not invented by an LLM.

### 13.7 Department Coordination Agent

Responsibilities:

- Identify missing departmental inputs.
- Determine responsible data owners.
- Draft task assignments.
- Prepare reminder messages.
- Track pending evidence.
- Explain reporting deadlines.

Actual notifications and task changes must comply with bank-approved policies and user confirmation requirements.

### 13.8 Executive Insight Agent

Responsibilities:

- Summarize validated report results.
- Explain significant period-over-period changes.
- Highlight material risks using approved metrics.
- Produce management briefing drafts.
- Present evidence behind each insight.

Clearly distinguish observed data from AI interpretations.

---

## 14. AGENT TOOL REGISTRY

Create a typed and permission-aware tool registry.

Example read-only tools:

- get_reporting_cycles
- get_report_status
- get_report_dependencies
- get_mapping_items
- get_missing_data_items
- get_department_tasks
- get_validation_issues
- get_reconciliation_results
- get_run_manifest
- get_job_status
- get_prior_period_comparison
- search_approved_documents
- inspect_authorized_data_lineage

Example proposal or confirmation-gated tools:

- propose_field_mapping
- propose_data_task
- draft_department_reminder
- prepare_report_run
- request_report_rerun
- prepare_management_summary

Each tool must define:

- Tool name
- Description
- Input schema
- Output schema
- Required permission
- Data sensitivity classification
- Side-effect classification
- Confirmation requirement
- Timeout
- Error handling
- Audit behavior

The agent must not approve regulatory returns, approve its own proposals, activate regulatory rules, bypass validation, or submit files to Bangladesh Bank.

---

## 15. RETRIEVAL-AUGMENTED GENERATION

Create an internal knowledge base for approved documents.

Support:

- PDF
- DOCX
- XLSX
- Approved internal policies
- Reference code lists
- Approved template specifications
- Previous authorized reporting documentation

Implement:

- Document ingestion
- Version tracking
- Text and table extraction
- Metadata-aware chunking
- Local or bank-approved embeddings
- Scoped semantic retrieval
- Keyword retrieval
- Source citations
- Document access permissions
- Retrieval evaluation

Do not send confidential banking data to external AI providers.

Disable external AI integrations by default.

Make all AI features optional so that the deterministic reporting system remains fully operational even when no AI provider is configured.

Protect the agent from prompt injection in uploaded documents, retrieved text and tool responses.

Treat retrieved content as untrusted data rather than executable instructions.

---

## 16. UI/UX DESIGN PHILOSOPHY

User comfort, understanding and productivity are the highest priorities.

Design an original, premium, modern enterprise banking interface.

The application must feel:

- Professional
- Calm
- Trustworthy
- Intelligent
- Clean
- Consistent
- Easy to navigate
- Easy to understand
- Comfortable for extended use

Avoid:

- Excessive gradients
- Decorative animations
- Oversized icons
- Unnecessary text
- Too many cards
- Excessive borders
- Cluttered dashboards
- Confusing navigation
- Generic template appearance

Use meaningful whitespace and a clear visual hierarchy.

Do not visually duplicate an existing proprietary banking or software interface.

---

## 17. TYPOGRAPHY AND DESIGN SYSTEM

Primary font: Google Sans.

Use Google Sans throughout the product where a licensed and bank-approved font distribution is available.

Use self-hosted font assets for private infrastructure.

Do not download font binaries from unauthorized sources.

If Google Sans is unavailable, use a bank-approved equivalent such as Inter until the authorized font asset is supplied.

Font hierarchy:

- Page heading: 28–32px, medium or semibold
- Section heading: 18–22px, semibold
- Metric value: 28–36px
- Body text: 14–15px
- Table text: 13–14px
- Secondary labels: 12–13px

Use tabular numbers for financial data.

Use consistent spacing tokens based on a 4px or 8px system.

Suggested color tokens:

Primary:        #145C48
Primary hover:  #104B3B
Navigation:     #142F2A
Background:     #F6F8FA
Surface:        #FFFFFF
Text primary:   #172B36
Text secondary: #64748B
Border:         #E2E8F0
Success:        #16866D
Warning:        #B7791F
Error:          #C24141
Information:    #2563EB
AI accent:      #6554C0

Use these as proposed design tokens, not mandatory bank branding.

Support light and dark themes using accessible semantic colors.

Status information must never depend on color alone.

---

## 18. APPLICATION LAYOUT

Create a professional desktop-first app shell.

Left sidebar:

WORKSPACE
- Overview
- Reporting Cycles
- Regulatory Returns
- Reporting Calendar

DATA MANAGEMENT
- Data Sources
- Data Mapping
- GL Mapping
- Basel Rules
- Department Inputs

OPERATIONS
- Validation Center
- Reconciliation
- Approval Center
- Export Center
- Job Monitor

INTELLIGENCE
- AI Workspace
- Agent Workflows
- Knowledge Base

GOVERNANCE
- Audit Trail
- Report Archive
- Administration
- Settings

Top navigation:

- Breadcrumb
- Global search
- Reporting period selector
- Notification center
- System environment indicator
- AI Copilot button
- User account menu

Main content:

- Context-aware page heading
- Relevant filters
- Primary task action
- Appropriate tables, charts or workflow views
- Contextual details drawer

Right sidebar:

- Collapsible AI Copilot
- Currently selected report context
- Relevant suggestions
- Agent execution status
- Evidence and citations

Support a collapsible left sidebar.

The AI sidebar must not unnecessarily reduce the space available for large financial tables.

---

## 19. EXECUTIVE DASHBOARD

Build a highly understandable operational dashboard.

Display live backend-derived metrics:

- Reports applicable to the selected cycle
- Reports awaiting preparation
- Approved reports
- Submitted reports
- Upcoming deadlines
- Blocking validation issues
- Pending departmental inputs
- Failed jobs
- Active processing runs

Include:

- Report readiness matrix
- Reporting deadline calendar
- Department task status
- Validation issue severity distribution
- Current execution activity
- Approval queue
- Report dependency graph
- Latest reporting events

Each metric must be clickable and navigate to the corresponding filtered view.

Distinguish clearly between:

- Source assessment readiness
- Actual data availability
- Report execution progress
- Validation status
- Approval status
- Submission status

Never label the original 67.7% source readiness as live automation progress.

All charts must support meaningful tooltips and drill-down where appropriate.

---

## 20. REGULATORY RETURN WORKSPACE

Each regulatory return must have a dedicated workbench.

Display:

- Report name
- Template ID
- Reporting period
- Deadline
- Current revision
- Responsible department
- Approval status
- Dependency status

Implement an interactive processing stepper:

1. Data extraction
2. Mapping and transformation
3. Validation
4. Reconciliation
5. Review
6. Approval
7. Export
8. Submission
9. Archive

Tabs:

- Overview
- Data Sources
- Field Mapping
- Extracted Data
- Processed Results
- Validation Issues
- Reconciliation
- Dependencies
- Approval History
- Export Files
- Audit History

Provide actions according to user role and current workflow state:

- Run report
- Retry failed stage
- Inspect results
- Request missing data
- Submit for review
- Approve
- Reject
- Generate approved files
- Record submission receipt

Show disabled actions with understandable explanations.

Never allow prohibited state transitions through direct API calls.

---

## 21. DATA MAPPING WORKSPACE

Create a professional interactive mapping editor.

Use a split-view or detail-drawer interface.

The main grid should contain:

- Bangladesh Bank field
- Source table
- Source column
- Mapping method
- Availability status
- Responsible owner
- Validation status
- Effective version
- Source workbook reference

Features:

- Global search
- Multi-column filtering
- Sorting
- Column visibility controls
- Resizable columns
- Sticky headers
- Server-side pagination
- Bulk draft import with preview
- Mapping comparison
- Change history
- Version differences
- Draft review and approval

Integrate an Ask AI option for individual mapping items.

AI recommendations must be saved as drafts and include supporting evidence, assumptions and uncertainty.

---

## 22. DEPARTMENT INPUT WORKSPACE

Implement seven departmental areas:

- Credit Risk
- Treasury and ALM
- Finance
- Risk Management
- Company Secretary
- Legal
- Branches and HR

Provide department-specific forms based on metadata.

Support:

- Reporting period selection
- Assigned tasks
- Required fields
- Typed financial inputs
- Evidence attachments
- Draft saving
- Bulk upload validation
- Revision history
- Submission for approval
- Independent departmental approval
- Nil attestations
- Missing-data explanations

Differentiate:

- Missing data
- Actual zero
- Invalid value
- Confirmed nil
- Not applicable

Do not automatically convert missing fields to zero.

---

## 23. VALIDATION AND RECONCILIATION CENTER

Design an issue-driven operational interface.

Each issue should show:

- Issue ID
- Report and period
- Affected field or COA item
- Severity
- Expected value
- Actual value
- Variance
- Validation rule
- Source lineage
- Responsible department
- Resolution status

Use a master-detail interface with a side drawer for investigation.

Provide:

- Filter by report, severity, department and status
- Group related errors
- View affected data
- Compare previous period
- Assign correction tasks
- Open evidence
- Ask AI to explain
- Prepare authorized rerun

For reconciliation, display:

- Expected control total
- Actual reported total
- Difference
- Approved tolerance
- Pass/fail status
- Evidence source

All reconciliation calculations must come from deterministic application services.

---

## 24. AI COPILOT UI

Create an intelligent chat interface integrated throughout the platform.

The copilot must support contextual questions such as:

"Why is this report blocked?"

"Which data items are unavailable?"

"What needs to be completed before generating ECAI?"

"Explain this reconciliation difference."

"Show the current status of the Past Due return."

"Which departments have outstanding inputs?"

"Compare this report with the previous quarter."

"Prepare a plan to complete all pending reports."

The AI interface should include:

- Conversation history
- Markdown rendering
- Source references
- Structured data tables
- Interactive charts from verified tool results
- Related report links
- Proposed action cards
- Expandable execution steps
- Tool result summaries
- Human approval requests
- Cancellation controls
- Retry controls

Support real-time streaming responses and execution events.

Do not display hidden model chain-of-thought.

Instead display concise, user-facing execution summaries and actual tool activity.

Example:

Step 1: Retrieved reporting cycle
Step 2: Checked report dependencies
Step 3: Identified three missing inputs
Step 4: Prepared proposed actions
Step 5: Waiting for user confirmation

These steps must reflect real tool events, not simulated animations.

---

## 25. AGENT WORKFLOW CENTER

Build a dedicated screen where authorized employees can launch and monitor controlled agentic workflows.

Example workflows:

- Reporting readiness assessment
- Missing data investigation
- Quarter-end reporting preparation
- Validation issue investigation
- Mapping coverage assessment
- Reporting dependency analysis
- Department task preparation
- Management summary preparation

Each workflow must display:

- Objective
- Initiating user
- Selected reporting period
- Execution plan
- Current step
- Completed steps
- Tool results
- Blockers
- Pending approval
- Final outcome
- Audit history

Allow authorized users to:

- Start workflows
- Pause or cancel when supported
- Review proposed actions
- Approve permitted actions
- Reject proposals
- Inspect outcomes
- Resume supported interrupted workflows

Use a visual timeline or execution graph.

Store workflow state so that page refreshes do not lose progress.

---

## 26. ADVANCED INTERACTIVE FEATURES

Implement:

- Global command palette
- Ctrl/Cmd + K search
- Keyboard navigation
- Real-time job notifications
- Contextual details drawers
- Saved filters
- Report favorites
- Date and reporting period filtering
- Expandable dependency diagrams
- Data lineage exploration
- Previous-period comparison
- Interactive financial charts
- Row-level evidence inspection
- Copyable error codes
- Accessible confirmations
- Loading skeletons
- Helpful empty states
- Error recovery

Use subtle animation for:

- Opening and closing drawers
- Expanding sections
- Navigation transitions
- Status updates
- Agent activity

Do not animate actual numeric data in a misleading manner.

Honor reduced-motion preferences.

---

## 27. ROLE-BASED ACCESS CONTROL

Implement roles including:

- Department Maker
- Department Checker
- RBS Maker
- RBS Checker
- Compliance Submitter
- Mapping Steward
- Finance and Risk Rule Approver
- ICT Operator
- Auditor
- System Administrator

Use server-side authorization for every protected operation.

Implement departmental and reporting scope restrictions.

A user must never approve their own submission.

Administrators must not bypass financial approvals merely because they possess administrative privileges.

AI tools must use the same authorization rules.

Local development may use synthetic test accounts, clearly separated from production authentication.

---

## 28. REPORT WORKFLOW STATE MACHINE

Implement a persistent state machine.

QUEUED
EXTRACTING
TRANSFORMING
VALIDATING
READY_FOR_REVIEW
IN_REVIEW
APPROVED
EXPORTED
SUBMITTED
ARCHIVED

Additional states:

BLOCKED
FAILED
CANCELLED
REJECTED
SUPERSEDED

Every transition must define:

- Source state
- Destination state
- Authorized role
- Preconditions
- Validation requirements
- Concurrency controls
- Audit event

Approval must bind to the exact report revision, configuration version, source snapshot, approved inputs, upstream dependencies and result hash.

Any substantive change requires revalidation and a new approval.

Do not allow previously approved results to be silently modified.

---

## 29. API DESIGN

Use a versioned REST API.

Base path:

/api/v1/

Implement API routes based on the supplied blueprint.

Core resources:

/templates
/cycles
/runs
/runs/{id}/rows
/runs/{id}/issues
/runs/{id}/reconciliation
/runs/{id}/dependencies
/runs/{id}/review
/runs/{id}/decisions
/runs/{id}/exports
/input-tasks
/input-revisions
/config-sets
/exports
/bundles
/jobs
/audit-events

AI resources:

/ai/conversations
/ai/conversations/{id}/messages
/ai/runs
/ai/runs/{id}
/ai/runs/{id}/events
/ai/runs/{id}/cancel
/ai/proposals/{id}/approve
/ai/proposals/{id}/reject
/ai/knowledge/documents
/ai/knowledge/search

Use:

- Strongly typed requests and responses
- Server-side validation
- Consistent problem-details errors
- Correlation IDs
- Idempotency keys
- Optimistic concurrency
- Cursor-based pagination
- Authorization checks
- Appropriate rate limits
- Documented error codes

Use Server-Sent Events or an approved equivalent for live job and agent execution events.

Provide fallback polling where streaming is unavailable.

Never expose raw SQL errors or confidential banking information.

Generate OpenAPI documentation and typed frontend API clients.

---

## 30. SECURITY REQUIREMENTS

This is banking software.

Security must be implemented from the beginning.

Require:

- Read-only CBS access
- Separate reporting database privileges
- Least-privilege service accounts
- SSO integration with the bank-approved identity provider
- MFA for sensitive roles
- TLS
- Encryption at rest
- Secure secrets storage
- Parameterized queries
- Server-side RBAC
- Department-level isolation
- Session security
- File upload validation
- Malware scanning integration
- CSRF protection where applicable
- XSS protection
- SSRF prevention
- Rate limiting
- Audit logging
- Dependency scanning
- Backup and disaster recovery
- Secure production configuration

Agentic AI-specific security:

- No unrestricted tool execution
- Tool-level authorization
- Scoped data retrieval
- Sensitive data redaction
- Prompt-injection resistance
- Human confirmation for permitted mutations
- No autonomous regulatory approval
- No automatic external submission
- No confidential data transmission to unauthorized model providers
- Bounded execution limits

No real bank credentials or customer information may be committed to Git.

Do not connect to production systems without explicit bank authorization.

---

## 31. CSV AND REGULATORY EXPORT ENGINE

Generate regulatory files using exact approved template metadata.

Support:

- Template header records
- Exact column names
- Exact column ordering
- Approved date formats
- Approved numeric precision
- Approved delimiter and quoting rules
- Approved encoding
- Approved line endings
- Approved filename conventions
- Approved nil representations
- Multi-file export bundles

Calculate and store a SHA-256 hash for each generated file.

Exports must be immutable after sealing.

Maintain:

- Report revision
- File manifest
- Row count
- File size
- Checksum
- Generated timestamp
- Approval record

Provide downloadable files only to authorized roles.

Clearly distinguish synthetic demo downloads from production regulatory exports.

Do not submit directly to Bangladesh Bank.

Compliance users will manually upload approved files and record submission receipts unless an authorized integration is separately established.

---

## 32. DEMO MODE AND DEVELOPMENT STRATEGY

The platform must run locally without access to the real CBS.

Create adapter interfaces for:

- Core banking data source
- Regulatory calculation executor
- Reporting persistence
- File storage
- Authentication
- AI provider

Implement a persistent local development adapter using synthetic data.

Synthetic datasets should represent:

- Customers
- Borrowers
- Loan accounts
- Deposit accounts
- Treasury transactions
- GL balances
- Rating records
- Collateral
- Department inputs
- Validation issues
- Reporting jobs

Clearly display DEMO MODE when using synthetic data.

Synthetic rules must be labeled as non-regulatory fixtures.

Include scenarios for:

- Successful report processing
- Missing departmental inputs
- Unmapped reference codes
- Blocked dependencies
- Reconciliation failure
- Rejected approval
- Failed background job
- Invalid agent action
- Successful controlled agent workflow

Use the same application contracts and domain invariants across demo and production adapters.

Do not implement fake frontend-only success states.

---

## 33. PERFORMANCE AND ACCESSIBILITY

Implement:

- Server-side pagination
- Virtualized tables for large datasets
- Indexed database queries
- Reporting-date partition filtering
- Set-based Oracle processing
- Bounded query execution
- Efficient background processing
- Query cancellation
- Appropriate caching
- Lazy loading
- Responsive layouts

Do not expose millions of CBS history records directly to the browser.

Target WCAG 2.2 AA accessibility.

Ensure:

- Keyboard operation
- Visible focus indicators
- Semantic headings
- Screen-reader labels
- Accessible form validation
- High-contrast text
- Reduced-motion support
- Understandable error messages

Treat performance and availability targets in the blueprint as provisional until bank-approved benchmarking is completed.

---

## 34. TESTING REQUIREMENTS

Implement comprehensive automated tests.

Unit tests:

- Domain rules
- Financial calculation helpers
- Workflow transitions
- Permission policies
- Metadata processing
- Dependency resolution

Integration tests:

- Oracle adapter contracts
- Snapshot extraction
- Configuration versioning
- Data mappings
- Job execution
- Approval concurrency
- File generation

Security tests:

- Unauthorized API access
- Cross-department access
- Self-approval prevention
- Stale approval rejection
- Sensitive data leakage
- Malicious file handling
- Agent tool permission bypass
- Prompt injection

Agent evaluation tests:

- Correct tool selection
- Evidence-grounded explanations
- Unauthorized tool rejection
- Confirmation requirement enforcement
- Missing knowledge handling
- False result prevention
- Interrupted workflow recovery

End-to-end tests:

- Login
- Cycle selection
- Past Due report execution
- Resolving missing inputs
- Validation
- Maker-checker approval
- Synthetic export
- Archive retrieval
- AI-assisted investigation

Include positive and negative financial fixtures.

Never claim regulatory correctness based solely on synthetic tests.

---

## 35. IMPLEMENTATION ORDER

Do not attempt to implement every feature simultaneously.

Phase 0 — Discovery and foundation planning:

- Inspect source files.
- Parse and validate the mapping workbook.
- Build the requirements traceability matrix.
- Identify unresolved regulatory questions.
- Produce Architecture Decision Records.
- Define module boundaries.
- Define API contracts.

Phase 1 — Application foundation:

- Set up the monorepo.
- Implement the design system.
- Build the app shell.
- Build authentication and authorization foundations.
- Define the database model.
- Implement synthetic development adapters.
- Create reporting cycles and template registry.

Phase 2 — First functional vertical slice:

Implement Past Due Loans, Template ID 1264.

Include all 30 mapped fields.

Implement:

- Source extraction
- Field mappings
- Minimum approved-rule framework
- Department input collection
- Validation
- Reconciliation
- Maker-checker workflow
- Synthetic CSV export
- Audit
- Archive

This must be a complete end-to-end working flow before expanding the platform.

Phase 3 — Shared reporting modules:

- GL mapping
- Basel rules
- Department workspaces
- Deposit concentration
- Borrower and defaulter returns
- Corporate returns
- Monthly and quarterly aggregate reporting
- Interbank exposure matrix

Respect all open regulatory decisions.

Phase 4 — Advanced regulatory dependency chain:

- All Claims
- ECAI after All Claims
- RBS Summary after its prerequisite results
- Cross-return validation
- Paired file validation

Phase 5 — Agentic AI:

- Build provider gateway.
- Build document retrieval.
- Implement read-only AI tools.
- Implement agent workflow orchestration.
- Add specialist capabilities.
- Implement contextual copilot.
- Add controlled proposed actions and approval checkpoints.
- Evaluate security and reliability.

The agent interface may be developed earlier, but real actions must depend on working backend capabilities.

Phase 6 — Production readiness:

- Complete testing.
- Run performance benchmarks.
- Conduct security review.
- Prepare production deployment documentation.
- Conduct bank-approved UAT.
- Verify accepted regulatory sample files.
- Perform parallel reporting runs.
- Obtain outstanding business decisions and approvals.

---

## 36. DOCUMENTATION REQUIREMENTS

Generate and maintain:

- README.md
- AGENTS.md
- System architecture documentation
- Component architecture diagram
- Deployment diagram
- DFD Level 0
- DFD Level 1
- Database ER diagram
- Report execution sequence diagram
- Agent workflow sequence diagram
- API documentation
- Data dictionary
- Data mapping manifest
- Role and permission matrix
- Architecture Decision Records
- Security model
- Threat model
- Test strategy
- Local development guide
- Deployment guide
- Operations runbook
- Production release checklist

Use Mermaid or other maintainable diagram sources for architecture documentation.

Update diagrams when actual implementation decisions change.

---

## 37. UI QUALITY REQUIREMENTS

Before considering any screen complete:

1. Open the actual application in a browser.
2. Test desktop and laptop viewport sizes.
3. Inspect the layout visually.
4. Verify typography and spacing.
5. Check Google Sans or the approved fallback font.
6. Verify all actions are functional.
7. Test loading, empty and failure states.
8. Check keyboard navigation.
9. Verify that tables do not overflow incorrectly.
10. Verify accessibility and contrast.
11. Confirm that all metrics derive from actual API responses.
12. Correct visual inconsistencies.

Do not deliver a collection of static screens.

The UI must interact with actual application services.

---

## 38. DEFINITION OF DONE

The development baseline is complete when:

- The application starts using documented local commands.
- The frontend and backend are integrated.
- The database migrations and synthetic fixtures work.
- The source workbook imports with verified counts.
- All 13 reports are represented in the registry.
- The 15 file layouts are represented with unresolved specifications clearly flagged.
- The Past Due pilot runs end to end using synthetic data.
- Report states persist.
- Validation actually blocks invalid reports.
- Maker-checker approval is enforced.
- Synthetic exports are generated and archived.
- Data lineage is visible.
- Agentic workflows execute real registered tools.
- AI actions respect permission and approval boundaries.
- The UI is professional, interactive and easy to understand.
- Tests are executed and results documented.
- Incomplete report handlers and unresolved decisions are clearly identified.

Production readiness requires additional bank-approved data validation, official template confirmation, regulatory rule sign-off, security testing and UAT.

Do not mark the platform production-ready without this evidence.

---

## 39. CODING EXECUTION INSTRUCTIONS

Begin by inspecting the existing project and reference documents.

Create an implementation plan, but do not stop after generating the plan.

Proceed with the actual development.

For each milestone:

1. Implement the relevant functionality.
2. Write appropriate tests.
3. Run linting and type checks.
4. Build the application.
5. Execute available tests.
6. Inspect the application in a browser.
7. Resolve identified defects.
8. Update documentation.
9. Report completed functionality and remaining blockers.

Do not erase unrelated existing code.

Do not introduce unnecessary dependencies.

Do not hardcode real banking credentials or regulatory values.

Do not claim that a feature works unless it has been implemented and appropriately verified.

Record unresolved items in a maintained decision register.

Prioritize correctness, security, maintainability, user experience and genuine functionality.

Start development now.
