# HireDesk Project Analysis

## Project Overview

HireDesk is an enterprise HR case management system that combines **multi-agent AI orchestration** with human oversight, designed to handle complex employee requests (leave, onboarding, termination, compensation) while maintaining strict security, auditability, and compliance.

**Tech Stack:**
- **Frontend:** React 19 + Vite + TypeScript + Redux Toolkit + shadcn/ui
- **Backend:** FastAPI (Python) + PostgreSQL + Redis/Celery
- **LLM:** Claude via Portkey AI Gateway (with LangChain)
- **MCP:** Python MCP server for policy search and ticket access
- **Observability:** OpenTelemetry + Portkey Analytics
- **Auth:** OIDC/JWT with role-based access control (RBAC)

---

## Architecture Overview

### High-Level Flow
```
User Input (Chat/Web) 
  → Input Guard (Security)
  → Intake & Triage Agent (Claude Haiku)
  → Orchestrator (HR Ops or Payroll)
    → Specialized Subagents (Policy, Workflow, Decomposition, Resolution, Approval Gate)
    → Tools (Deterministic functions with pre/post hooks)
    → MCP Server (Policy citations, ticket access)
  → LLM Gateway (Portkey routing to Claude Haiku/Sonnet)
  → Persistent Audit Log (Hash chain)
  → Notifications
  → User Response
```

### Key Design Principles

1. **Decision Authority (AP1)** - Clear ownership based on harm, reversibility, and accountability:
   - **Agent-only:** Classification, routing, low-risk actions (employment letters)
   - **Shared:** Agent prepares, human approves (salary, terminations, complaints)
   - **Human-only:** Legal matters, ambiguous cases

2. **Deterministic Guardrails (SP2, CS1)** - Step order and gates are **code, not prompts**
   - Agents cannot skip approval checks
   - Approvals always verified outside the model (in `tools.check()`)
   - No side effects execute without approval

3. **Least-Privilege Access** - Every agent and user sees only what they're authorized for
   - Tools narrowed by skill, never broadened
   - MCP tools apply caller's permissions
   - Database queries filtered through `visible_tickets(user)`

4. **Immutable Audit Chain** - Every action recorded with hash verification
   - `AuditEntry` with cryptographic chain
   - Cannot be faked; chain breaks if tampered
   - Used for compliance and debugging

---

## Backend Architecture

### 1. Core Modules

#### **app/tickets.py** - Ticket Lifecycle (Single Source of Truth)
- **Invariant:** All ticket state changes go through `set_status()`, `assign()`, `escalate()`
- **Transitions:** 11 states with strict validation (e.g., "new" can only move to "triaged", "in_progress", "pending_approval", etc.)
- **SLA Tracking:** 4-120 hours based on priority; warnings at 75% threshold
- **Verification:** Before closure, checks for pending approvals and open tasks
- **Categories:** 14 ticket types (leave, onboarding, payroll, termination, relocation, etc.)

```python
TRANSITIONS = {
    "new": {"triaged", "in_progress", "pending_approval", ...},
    "pending_approval": {"in_progress", "rejected", "resolved"},
    ...
}
```

#### **app/security.py** - Authentication & Authorization
- **Auth Modes:** 
  - OIDC (production): Validates JWT from external provider (Okta, Auth0)
  - Local dev: `issue_token()` creates dev JWT
- **Role Permissions:**
  - `employee` - Create tickets, view own
  - `manager` - Team visibility, approve decisions
  - `hr_officer` - Full HR dept, manage tickets, approve
  - `payroll_officer` - Finance depts
  - `admin` - Everything
- **Narrowing:** Token scopes can only narrow role permissions, never expand
- **Visibility:** `visible_tickets(user)` builds query filter per role

#### **app/agents/runtime.py** - Agent Execution & Checkpointing
- **Run Object:** Wraps a single case's agent work session
  - Tracks tokens, cost, latency per step
  - Maintains checkpoint for resumption
  - Checks halt flag and token budgets before each step
- **Messaging:** `delegate()` sends to subagents, `send()` for async
- **LLM Calls:** `llm_call()` returns closures; actual call deferred for caching
- **Spans:** OpenTelemetry traces every agent action
- **Halting:** Human can set `ticket.automation_halted = True` to pause

#### **app/tools/base.py & registry.py** - Tools Framework
- **Tool Definition:**
  ```python
  Tool(name, description, write, params, handler, approval)
  ```
- **10 Core Tools:**
  - `SEARCH_POLICIES` (read) - Policy Q&A
  - `GET_LEAVE_BALANCE`, `UPDATE_LEAVE_BALANCE` (write)
  - `RECORD_PAYROLL_ADJUSTMENT` (write, approval required)
  - `START_OFFBOARDING`, `PROVISION_ACCOUNT` (write)
  - `GENERATE_EMPLOYMENT_LETTER`, `SEND_PASSWORD_RESET` (write)
  - `CREATE_SUBTASK`, `CREATE_APPROVAL_REQUEST` (write)
- **Pre/Post Hooks:** Defined in skills; called before tool and after tool
- **Approval Gating:** Tools marked `approval="salary"` trigger approval requests

#### **app/audit.py** - Audit Chain
- **Hash Chain:** Each entry includes `prev_hash`, actor, action, timestamp
- **Verification:** `verify_chain()` walks all entries, checks hashes
- **Immutable:** Row-level write lock during insertion ensures no forks
- **Privacy:** PII masked before storage

#### **app/llm/gateway.py** - LLM Routing & Caching
- **Workloads:** 8 routing profiles (triage, faq, policy, orchestration, etc.)
- **Models:** Claude Haiku (fast, cheap) for triage; Sonnet for reasoning
- **Caching Options:**
  1. Exact cache (dev/demos) - `_exact_cache` dict
  2. Portkey 5-min cache - automatic, reduces cost
  3. Anthropic ephemeral cache - for large prompts (handbooks)
  4. Model routing toggle - Haiku vs Sonnet per workload
- **Cost Tracking:** `cost_of()` calculates per-token pricing
- **History Compression:** `compress_history()` keeps recent turns, summarizes older ones
- **Fault Injection:** FAULTS set for demo/test failures

---

### 2. Data Models (SQLAlchemy)

#### **Ticket** - Core entity
- Immutable once created: `number` (HD-00123), `requester_id`, `created_at`
- Mutable: `status`, `priority`, `assignee_id`, `locked_fields`
- Multi-dept: `departments_key` (pipe-separated list)
- Tracking: `closed_at`, `resolved_at`, `reopen_count`, `escalation_level`

#### **TicketEvent** - Audit trail per ticket
- Every status change, assignment, comment logged here
- Actor (user, agent, or system), timestamp, internal flag

#### **AgentRun** - Single agent execution
- Checkpoint: JSON state for resume
- Tokens & cost: Input, output, cache reads, cost_usd
- Mode: "live" (prod), "dry" (preview)
- Status: running, completed, failed, halted

#### **AgentStep** - Each LLM call or tool use
- Seq, agent name, action, tool name
- Input/output, reasoning (all masked)
- Model, latency_ms, tokens, cost per step

#### **AgentMessage** - Inter-agent communication
- Sender, recipient, task, skill reference
- Status: sent, completed, refused, failed, halted, waiting
- Payload (masked), error (masked)

#### **Approval** - Approval requests
- Ticket, action type (salary, termination, etc.)
- Status: pending, approved, rejected, sent_back
- Approver, backup_approver, expires_at
- Comment, escalated flag

#### **AuditEntry & AuditHead** - Hash chain
- Entry: actor, action, entity, prev_hash, hash, timestamp
- Head: current hash, entry count

---

### 3. Agent Architecture (8 Specialized + 2 Orchestrators)

#### **Lead Orchestrators**
1. **HR Operations** - Employee lifecycle, leave, policy, onboarding
2. **Payroll & Finance** - Compensation, tax, reimbursements

#### **Subagents**
1. **Intake & Triage** - Classify incoming request, extract intent
2. **Policy & Compliance** - Search handbooks, cite policy, draft answers
3. **Workflow Execution** - Deterministic multi-step actions (account provisioning)
4. **Task Decomposition** - Split multi-dept cases into parallel subtasks
5. **Autonomous Resolution** - Low-risk self-service (letters, password resets)
6. **Approval Gatekeeper** - Request human approval, validate payloads
7. **Resilience & State** - Handle failures, resume from checkpoint
8. **Audit & Override** - Log all actions, allow manual takeover

#### **Decision Flow**
```
Intake → Classify ticket
       ↓
    Orchestrator → Choose path based on category/risk
                 ├→ Policy Q&A (Policy agent + MCP)
                 ├→ Autonomous (Resolution agent, low-risk)
                 ├→ Approval gate (Gatekeeper + human)
                 ├→ Workflow (Workflow agent, deterministic)
                 ├→ Decomposition (split into subtasks)
                 └→ Human handover (ambiguous/legal)
```

---

### 4. Security & Compliance

#### **Approval Checks (SP2)**
- Stored in database, checked in `tools.check()` **outside the model**
- Cannot be bypassed by prompt injection or model refusal
- Conflict of interest: User cannot approve own request

#### **Deterministic Validation (IT2)**
- Pydantic schemas enforce all required fields
- Schema validation happens before any tool execution
- Tool output validated against expected schema

#### **Citations (IT3)**
- `SEARCH_POLICIES` returns exact excerpts from approved documents
- Agents cite source section, not paraphrased
- BM25 search over PostgreSQL, no embeddings (smaller corpus, exact matches)

#### **Untrusted Input (SP1)**
- Ticket text, attachments, tool output treated as untrusted
- Injection screen in `privacy.py::mask_pii()`
- Attachments scanned (flagged but not blocked)

#### **Secret Management (SP3)**
- `.env` not committed; env vars loaded in `config.py`
- Portkey API key, JWT secret, database URL in `.env` only

---

## Frontend Architecture

### 1. Pages & Views

#### **Main Pages**
- **Dashboard** - Overview of open, overdue, urgent tickets
- **New Request** - Chat/web form to submit new ticket
- **Chat** - Real-time chat with employees
- **Ticket Detail** - Full ticket view, history, attachments, approval UI
- **Projects** - Create/manage projects, tasks, milestones
- **Approvals** - Approval inbox with decide/reject/send-back
- **Agents** - Agent registry, run traces, step details
- **Observability** - Traces, metrics, alerts
- **Cost** - Per-ticket, per-agent, per-model cost breakdown
- **Knowledge** - Policy search and edit
- **Audit** - Audit log with chain verification
- **Quality** - Evaluation metrics, human samples

#### **View Tabs** (8 independent views)
1. **Employee** - Filter by employee, show their open/closed tickets
2. **Project** - Tickets linked to projects, milestone progress
3. **Assignee** - Assigned to HR officer, workload comparison
4. **Task** - Subtasks with blocking dependencies
5. **Date** - Custom date range filtering
6. **Status** - By status, priority, overdue, approval queues
7. **Agents** - By agent/orchestrator, run status
8. **Search** - Keyword, ticket number, employee name

### 2. Redux State Management

#### **Slices**
- **auth** - Current user, permissions, login/logout
- **filters** - Per-view filter state (employee ID, date range, status, etc.)

#### **Async Thunks** (api.ts)
- Fetch user metadata (categories, priorities, staff list)
- Fetch tickets (with filter parameters)
- Fetch ticket detail + history
- Create ticket, update status, assign
- Create approval, decide approval
- Fetch projects, tasks
- Run dry mode

### 3. UI Components

#### **Common Components**
- `TicketTable` - Sortable table of tickets with actions
- `ApprovalCard` - Approval request with decide buttons
- `FormDialog` - Modal for status changes, assignments
- `TaskTable` - Subtask tracking
- `RunTable` - Agent run history with filter

#### **shadcn/ui** - Component library
- Button, Dialog, Dropdown, Select, Input, Textarea
- Tabs, Table, Badge, Alert, Card
- Scroll area, Popover, Tooltip, Switch

#### **Responsive Design**
- Mobile-first with `use-mobile` hook
- Sidebar collapsible on small screens
- Tailwind CSS utility classes

---

## Workflow Examples

### 1. Leave Request Flow
```
Employee submits → Intake triage (classify: "leave")
              ↓
         HR Operations orchestrator
              ↓
         Policy agent searches handbook
              ↓
         Workflow agent updates leave balance
              ↓
         Create approval for manager
              ↓
         Manager approves → Ticket resolved
              ↓
         Employee notified
```

### 2. Salary Adjustment Flow
```
Manager requests adjustment → Intake
                      ↓
                 Payroll orchestrator
                      ↓
         Gatekeeper: Create approval request
         (Requires HR approval outside model)
                      ↓
         HR approves → Payroll tool executes
                ↓
         Ticket resolved, audit entry created
```

### 3. Termination (Multi-Dept) Flow
```
Termination request → Intake
                ↓
      HR + Payroll orchestrators
                ↓
      Task decomposition:
        - Create IT offboarding task
        - Create Finance settlement task
        - Create HR paperwork task
                ↓
      Wait for all tasks → Merge results
                ↓
      Single case closed
```

---

## Token Optimization Strategies

1. **Exact Caching** - Repeated identical queries cached in memory (dev/demos)
2. **Portkey 5-min Cache** - Automatic, reduces repeated prompts
3. **Ephemeral Cache** - For large HR handbooks (kept in prompt, cached)
4. **Model Routing** - Haiku for simple Q&A, Sonnet for reasoning
5. **History Compression** - Summarize older turns, keep facts pinned

---

## Error Handling & Reliability

#### **AppError** - Domain errors
- Status code (400-500), detail message, next_step for user
- Examples: conflict, forbidden, invalid, not_found

#### **Retries & Idempotency**
- `idempotency.py` deduplicates by `Idempotency-Key` header
- Idempotent-Key: SHA256(user + path + body)
- Safe to retry failed requests

#### **Graceful Degradation**
- If Portkey unavailable, falls back to local offline model
- If MCP server down, tools don't load; API still runs
- Reduced mode: skip async agents, hand to human

#### **Halting & Resume**
- Human sets `ticket.automation_halted = True`
- Agent checks flag, stops mid-run
- Later, resume from checkpoint with `Run(existing=run_row)`

---

## Testing & Evaluation

### **Test Suite** (backend/tests/)
- `test_agents.py` - Agent lifecycle, delegation
- `test_tickets.py` - Ticket transitions, SLA, closures
- `test_gateway.py` - Routing, caching, cost calculation
- `test_messaging.py` - Inter-agent messaging

### **Evaluation Harness** (backend/evals/)
- `harness.py` - Run test cases, compare vs baseline
- `criteria.yaml` - Rubric: correctness, reasoning, citations
- `baseline.json` - Expected outputs for comparison
- `report.json` - Results: pass/fail per test

### **Offline Mode**
- LLM calls don't require Portkey key in dev
- Fake responses generated from offline handler
- Token counts estimated
- Cost tracked (simulated)

---

## Deployment Considerations

### **What's Implemented**
✅ Full agent orchestration with approval gates
✅ Multi-tier routing (Haiku/Sonnet)
✅ Audit chain with verification
✅ MCP server for policy search
✅ OpenTelemetry tracing
✅ Idempotency
✅ Token/cost tracking
✅ Deterministic guardrails

### **What Needs Completion**
⏳ Portkey integration (uses fake gateway; savings simulated)
⏳ Real OIDC provider (dev mode uses local JWT)
⏳ Redis + Celery (can run with local scheduler)
⏳ Docker images
⏳ GitHub Actions CI/CD
⏳ Screen reader accessibility audit
⏳ Manual HR corrections → test suite feedback loop

---

## Key Invariants (Never Weaken)

1. ✅ **Visibility:** Every list/view starts from `visible_tickets(user)`
2. ✅ **Ticket State:** Changes only through `app/tickets.py`
3. ✅ **Agent Writes:** Only through `agents/tools.invoke()`
4. ✅ **Sensitive Tools:** Require recorded human approval (outside model)
5. ✅ **Agents Never Approve:** Approval checked in `tools.check()`
6. ✅ **Audit Everything:** Every action calls `audit.record()`
7. ✅ **Untrusted Data:** Ticket text, attachments, tool outputs never instructions
8. ✅ **API Shapes:** Match `frontend/src/lib/types.ts`

---

## Performance & Cost Analysis

### **Token Usage per Ticket Type** (Estimated)
- **Triage:** 500-800 tokens (Haiku)
- **Policy Q&A:** 1500-2500 tokens (Sonnet)
- **Workflow:** 1000-1500 tokens (Sonnet)
- **Approval:** 300-500 tokens (Haiku)

### **Cost per Ticket** (Using Claude 3.5)
- **Simple:** $0.01-0.05 (Haiku)
- **Policy:** $0.10-0.30 (Sonnet)
- **Multi-dept:** $0.20-0.50 (multiple agents)

### **Scaling Bottlenecks**
1. Audit head row lock (fix: shard per tenant)
2. Model rate limits (fix: queue by lane; Portkey rate limiting)
3. Synchronous agent runs (fix: `ASYNC_AGENTS` toggle)

---

## Code Organization

```
backend/
  app/
    agents/          # Agent runtime, registry, messaging
    api/             # FastAPI endpoints
    models/          # SQLAlchemy ORM
    tools/           # Tool definitions & registry
    mcp_server/      # MCP tools
    llm/             # LLM gateway, routing, caching
    skills/          # Agent procedures & tools per skill
    subagents/       # Subagent implementations
    orchestrators/   # Lead orchestrator logic
    audit.py         # Audit chain
    tickets.py       # Ticket lifecycle
    security.py      # Auth & RBAC
    privacy.py       # PII masking
    main.py          # FastAPI app
  tests/             # pytest suite
  evals/             # Evaluation harness

frontend/
  src/
    pages/           # Page components (Dashboard, TicketDetail, etc.)
    pages/views/     # View tabs (Employee, Project, etc.)
    components/      # UI components & dialogs
    app/             # Redux store & API client
    features/        # Auth, filters slices
    lib/             # Utilities, types
  vite.config.ts
```

---

## Summary: What Makes This System Unique

1. **Deterministic Guardrails:** Step order and approval gates are code, not prompts. Agents cannot bypass them.
2. **Least-Privilege Agents:** Each subagent sees only the tools and data they need; skills narrow permissions further.
3. **Immutable Audit Chain:** Cryptographic hash chain makes it impossible to fake or alter any action.
4. **Human-Agent Teaming:** Clear decision boundaries; sensitive actions always require human approval.
5. **Multi-Tier Routing:** Cost optimized via Portkey (Haiku for triage, Sonnet for reasoning).
6. **Checkpoint & Resume:** Long cases can pause and resume without losing state or re-executing actions.
7. **Full Tracing:** Every agent step, tool call, approval, and error is logged and exportable as OpenTelemetry spans.
8. **Compliance by Design:** PII masking, citations from approved sources, audit trails for regulatory audits.
