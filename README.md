# RBS reporting workspace

A local Risk Based Supervision reporting application for inspecting the supplied mappings and exercising the Past Due Loans pilot. The desktop workspace combines a cycle register, source-coverage chart, return workbench and contextual assistant.

> **Status: local demo on synthetic data.** It is not connected to a core banking system and is not approved for regulatory submission. One return, Past Due Loans (template 1264), runs end to end. The repository contains internal bank reference material, so keep it private.

## Contents

- [What is included](#what-is-included)
- [Start locally on Windows](#start-locally-on-windows)
- [Exercise the pilot](#exercise-the-pilot)
- [Sources and verification](#sources-and-verification)
- [Local folder agent](#local-folder-agent)
- [Configuration](#configuration)
- [Repository layout](#repository-layout)
- [Troubleshooting](#troubleshooting)
- [All documentation](docs/README.md)

## What is included

- A register of 13 Bangladesh Bank RBS returns with 641 assessed data items and 25 interbank exposure types
- A maker-checker workflow with role checks, versioned changes, and append-only audit and revision records
- A separate worker that processes runs, validates them and compares control totals
- Sealed CSV export with a SHA-256 hash
- An assistant that answers from recorded application data, and an optional file agent that uses a local Ollama model

| Part | Technology |
| --- | --- |
| Web | Next.js 15, React 19, TypeScript |
| API and worker | ASP.NET Core on .NET 10 |
| Demo storage | SQLite |
| File agent (optional) | Ollama with `qwen3:8b` |

## Start locally on Windows

Install Git, the .NET 10 SDK and Node.js with npm, then clone the repository:

```powershell
git clone https://github.com/masrufOfficial/RBS.git
cd RBS
```

Frontend dependencies are pinned in the npm lockfile. The report uses the installed Segoe UI font with locally hosted Inter as its fallback. Navigation and toolbar glyphs are sourced from Microsoft Fluent System Icons under the included MIT license. First-time dependency restoration requires a package mirror or internet access.

Double-click `start.bat`. It starts the services, opens the workspace in Chrome, and stops the services about 10 seconds after the last RBS tab closes. Closing the console window also stops them. Chrome Memory Saver can unload an inactive tab, which counts as closing it.

To keep the services running regardless of browser tabs, use:

```powershell
.\ops\scripts\start-demo.ps1
```

Open http://127.0.0.1:3000. The launcher starts the loopback ASP.NET Core API on port 5138, its independent worker, and Next.js. Ctrl+C ends the launcher. On this workstation the frontend helper stages source alongside its dependencies on drive C because the workspace drive has limited free space.

The demo account selector in the lower left switches synthetic identities. It is intended for a single trusted workstation. Never expose either local service through a public tunnel or bank reverse proxy.

## Exercise the pilot

1. Open **Regulatory returns → Past Due Loans** in Q4 2026.
2. Switch to **Credit Risk Maker**, enter the synthetic ICRRS score, and submit. Zero is accepted as a value.
3. Switch to **Credit Risk Checker** and verify the input.
4. Switch to **RBS Maker**. Run the report. Select a missing-key or variance fixture to inspect a failed validation, then retry the standard scenario.
5. Inspect the processed row, the workbook fields, and the frozen source in **Run evidence**. Submit the revision for review.
6. Switch to **RBS Checker** and approve or reject. A rejected run must go through execution and review again.
7. Switch to **Compliance**, seal and download the demo CSV, then record a demo receipt to archive. The SHA-256 in the workbench identifies the exact result bytes.

The other 12 returns have source-backed metadata and seeded cycle statuses. Production handlers, holiday rules and accepted file specifications require additional implementation and bank approval. The cycle fixtures are quarter-end and monthly examples. The mapping chart describes source assessment only.

## Sources and verification

- `python ops/scripts/import_mapping.py` imports the XLSX with openpyxl. The XLSX is not in this repository; see the [reference list](docs/references/README.md). The generated catalogue is included for offline startup.
- `dotnet build apps/api/Rbs.Api.csproj` builds the API and worker entry points.
- `.\ops\scripts\web.ps1 build`, `.\ops\scripts\web.ps1 lint`, and `.\ops\scripts\web.ps1 check` verify the frontend.
- `python tests/test_pilot.py` runs API and worker integration tests against a new temporary SQLite database. Requires Python requests, Playwright Chromium, and the local web app on port 3000 for the isolated browser pilot.
- `python tests/browser_smoke.py` checks a running demo from Chromium. Requires Python Playwright and its Chromium browser.

The local database defaults to `.runtime/demo.db`. Set `RBS_DEMO_STORE` for an isolated run. API and worker must use the same absolute path. Restore a stopped demo by copying its SQLite database and matching source catalogue together.

Project records include the [implementation plan](docs/implementation/baseline.md), [decision register](docs/implementation/decisions.md), [traceability matrix](docs/implementation/traceability.csv), and [local API contract](docs/implementation/api.md).


For an installed Chrome browser, set `$env:RBS_BROWSER_CHANNEL = "chrome"` before running the browser tests. To start an additional month-end cycle, open **Reporting cycles** as RBS Maker.

## Local folder agent

In desktop Chrome or Edge, open **Copilot > File agent** alongside any report, or open **Explorer**. Both views share your folder, model, task and activity for the current reporting period and role. Choose **Open folder** to work on disk, or **Use demo folder** for a persistent folder in this browser profile. Select **Folder agent** for code and text tasks or **RBS generator** for a working draft based on the visible reporting period. Enter a task, run it, and open the resulting files in Explorer. You can close the panel or navigate between workspace pages during a run. Changing the reporting period or role starts a new folder session. Stop cancels further model requests and retains completed file operations.

The model runs through Ollama on loopback port 11434. On a new workstation, start Ollama, run `ollama pull qwen3:8b`, then `ollama create rbs-generator -f config/RbsGenerator.Modelfile` from the repository root. The model dropdown lists locally installed models. The RBS profile reuses the Qwen weights and configures them for drafting. The agent can list folders, read UTF-8 text, create directories and write files. Each run has a 16-step limit and each text file has a 48 KB limit. Model reads accept up to 12,000 characters per file.

`python tests/test_folder_agent_live.py` exercises the installed models against synthetic files in an isolated Chrome profile.

## Configuration

Every setting is optional.

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `RBS_DEMO_STORE` | `.runtime/demo.db` | SQLite file. The API and worker must use the same absolute path. |
| `RBS_DEMO_PORT` | `5138` | API port. The web proxy in `apps/web/next.config.mjs` always targets 5138, so change both together. |
| `RBS_BROWSER_CHANNEL` | Playwright Chromium | Set to `chrome` to run the browser tests in installed Chrome. |

## Repository layout

| Path | Content |
| --- | --- |
| `apps/api` | API, worker, workflow rules and Past Due Loans pilot |
| `apps/web` | Next.js workspace |
| `config` | Mapping catalogue, reference passages and Ollama model profile |
| `db/migrations` | SQLite schema with append-only triggers |
| `docs` | Design records, API contract, decisions and references |
| `fixtures/synthetic` | Synthetic source data |
| `ops/scripts` | Start, build and import scripts |
| `tests` | API, worker and browser tests |
| `start.bat` | One-click local start |

Local databases, logs, build output and `.env` files are excluded from Git.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| "Install the .NET 10 SDK" | Install the SDK, not only the runtime, and open a new terminal. |
| "Port 3000 or 5138 is in use" | Close the other program using that port, then start again. |
| RBS stopped while its tab was in the background | Chrome Memory Saver unloaded the tab. Run `start.bat` again, or add `127.0.0.1` to the sites Chrome keeps active. |
| The file agent lists no models | Start Ollama and install a model as described in [Local folder agent](#local-folder-agent). |
| You need a clean demo | Stop RBS and move `.runtime/demo.db` elsewhere. A new database is created at the next start. |
