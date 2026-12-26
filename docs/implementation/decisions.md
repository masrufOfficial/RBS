# Decision register

The blueprint assigns the following open decisions. Each remains pending bank confirmation.

| Q ID / risk | Decision required and owner [P] |
| --- | --- |
| Q01 Critical | Original BB upload templates/reference codes, actual header/date/frequency, missing upload field mentioned in PDF p.21; Compliance confirm with BB; do not infer field. |
| Q02 High | Deposit frequency M vs template header Y (S2 01 B4); Compliance certify calendar and BEG frequency independently. |
| Q03 High | Matrix has 25 codes (50010022 absent) and 19 not fully mapped; Treasury/Risk certify exposure coverage and skipped code. |
| Q04 High | Risk/Basel rules, CCF, haircuts, eligibility, weights, capital/NSFR/LCR formulas and tolerances; Finance/Risk sign approved version. |
| Q05 High | As-of customer, rating, limits, group, collateral, history joins and completeness; DBA/Credit confirm sources and grain. |
| Q06 High | 26 likely-nil items plus matrix seven nil exposure types; Treasury/Finance written confirmation per period, approved representation. |
| Q07 High | Missing/potential manual sources (116 + 65 partial); business owners assign each exact mapping item, evidence, due date and input key. |
| Q08 High | Top 50 ranking unit, ties and consolidation; Compliance/Credit approve definition for each concentration report. |
| Q09 High | Production runtime, Oracle version, AD/IdP, storage, permissions, retention, DR and performance; ICT/InfoSec approve. |
| Q10 High | Missing official sample and baseline returns; Compliance supply accepted historic files, signed GL/CL control totals and UAT fixtures. |

## Engineering decisions

P · Use an on-device SQLite adapter for the demo, with a transaction covering state changes and audit events. Run the worker as an independent process against the same store.

P · Run deterministic read tools locally. The demo has no network model dependency.

P · Bind local services to loopback and offer distinct synthetic identities. Production deployment requires a separately configured identity provider.
