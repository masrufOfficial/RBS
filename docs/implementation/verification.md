# Local verification, 19 December 2026

The final build used .NET SDK 10.0.405, Microsoft.Data.Sqlite 10.0.16, Next.js 15.5.31, React 19.3.1, TypeScript 5.9.3, Lucide React 0.468.0 and local Inter assets 5.3.2. The UI and API were served on loopback. The development store contained synthetic records.

| Check | Result |
| --- | --- |
| Workbook importer | 13 expected IDs, 15 layouts, 641 assessed items, 396 COA lines, 245 detail fields, 25 separate interbank types, 30 pilot fields, six exact assessment counts |
| Reference index | 1,035 searchable passages with document digests and source locators |
| ASP.NET build | Succeeded with zero warnings and zero errors |
| Next.js production build, ESLint and strict TypeScript | Passed |
| API and worker pilot | Checked unauthorized access, version conflict, role restrictions, explicit zero, missing source fixture, missing key, negative balance, zero net exposure, reconciliation variance, retry, rejection, approval, sealing, checksum, receipt and archive |
| Browser pilot | Submitted and verified an input, processed a return, reviewed, approved, exported and archived through the real API in an isolated database |
| Cycle commands | Accepted a new quarter-end cycle and rejected an invalid day and a duplicate period |
| Registry and read tools | Checked monthly and quarterly counts, mapping pagination totals, read-tool results, prohibited action handling and ECAI dependency evidence |
| Browser workspace | Checked command search, field mapping, evidence search, empty export queue, period switching, theme, copilot controls and horizontal overflow at widths 1440, 1280 and 390 pixels |

Four integration test methods and the separate browser smoke script passed. Browser tests used installed Chrome through Playwright. Desktop and laptop overview screenshots were inspected. The generated OpenAPI endpoint and both local service entry points responded successfully.

Bank acceptance, official CSV comparisons, production identity and Oracle adapter tests, full WCAG conformance, load capacity and disaster recovery remain unverified.



## Reporting canvas and agent panel

The revised workspace passed the Next.js production build, ESLint and strict TypeScript checks. The browser smoke test verified pointer resizing, keyboard resizing to both limits, width restoration after reload, double-click reset and mobile dialog dismissal with Escape. The deadline chart opened the reporting calendar with the selected day applied. Desktop and laptop screenshots were visually inspected at 1440 × 960 and 1280 × 800.


## Reference layout verification, 20 December 2026

The reporting overview uses a three-column canvas, six KPI cards, Microsoft Fluent Regular navigation and toolbar icons, and a Segoe UI font stack. Charts use the selected cycle's RBS records. Desktop and laptop captures were inspected. Software rendering was used for stable headless Chrome screenshots.

The production build, ESLint and strict TypeScript checks passed. Browser checks covered frequency filtering, clearing filters, the File menu, report tabs, drill-downs, resizing and restoring the agent panel, and mobile dismissal. All four pilot integration tests passed.

## Full-screen workspace and profile

The workspace fills the browser viewport by default. View > Toggle full screen also switches browser presentation mode. The header portrait opens Masruf Rahman's profile, with access to workspace settings and the synthetic demo role selector. Appearance and agent controls use the existing browser preferences.

Chrome verified the exact workspace bounds at 1920 by 1080, decoded the profile photo, opened every sidebar destination, entered and exited reading view, and applied both appearance settings. The desktop, laptop and phone smoke checks and all four synthetic pilot tests passed. These presentation changes require no bank confirmation.

## Local model and folder explorer

The Explorer uses browser directory handles and a local Ollama chat endpoint. Qwen performs folder tasks. The RBS generator profile uses the same weights with reporting instructions and the active session's cycle records. Generated drafts are ordinary working files. Approval, export sealing and submission remain in the pilot workflow.

A Chrome native-picker check selected a temporary synthetic project under fixtures, ran nested directory and file actions, and independently checked the resulting file on disk. A live model test created a draft folder, wrote a text fixture, read and revised it with the RBS generator, and reopened it after reload. A separate browser test simulated an external edit between read and write and an out-of-folder path. The external revision survived and the invalid path was rejected.

Each file change journals the expected content, replacement content, actor and path in IndexedDB before applying the disk operation. The browser marks the journal entry applied after the write closes. Browser storage and the operating system have separate transaction boundaries. A process exit between these steps can leave a pending journal entry. This journal is local to the browser profile. The native picker requires browser permission for the selected folder.

No regulatory calculation or approval rule changed. Bank confirmation of generated drafts for regulatory use is outside the synthetic pilot.

The API and frontend production builds, lint and type checks passed. All four pilot integration tests passed. One browser smoke run timed out waiting for the November overview count. The same check passed on rerun. Additional folder checks preserved a file exceeding the model read limit.

## Copilot file agent

The right-hand Copilot panel offers report chat and file work. Copilot and Explorer share the folder, task, model, activity and preview within a reporting period and role. The API and frontend builds, lint, type checking, browser smoke tests, folder conflict tests and all four pilot integration tests passed. A phone browser check verified that the panel fits at 390 pixels and keeps its folder and task after dismissal and reopening.

The live local model created and wrote a synthetic nested file from Copilot. It initially generated a mistyped extra directory before correcting the path. Its tool activity exposed those attempts. The test also opened the same file preview in Explorer after switching back to report chat. This UI change introduces no new bank confirmation.
The live RBS generator then read and updated the file from Copilot. The test compared the generated return status with the scoped API record and reopened the saved draft after reload.

## Windows launcher

`start.bat` runs `ops/scripts/start-local.ps1`, which stops the API, worker and frontend after the last workspace tab closes. A Chrome check against a temporary synthetic database confirmed that the services survive an idle tab, a refresh and closing one of two tabs, and that they stop after the last tab closes or the launcher is killed. No application code, regulatory behavior or bank confirmation changed.
