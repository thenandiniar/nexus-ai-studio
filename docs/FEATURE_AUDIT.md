# Functional audit • 0.2.0-alpha.1
Baseline review found 30 navigation entries with only 11 connected to working views. Social Intelligence and Content Performance shared one report. Spider Protocol existed in the working tree. No live social sync was present. Revision 2 uses Alembic Operations and SQLite user_version. This update requires no migration.

All original navigation labels are listed below. Hash routes with spaces are URL encoded. Hidden or consolidated pages have no separate destination. WORKING applies only to the described scope. LOCAL ONLY in the Web column means not available in the browser edition. Complexity is M (moderate) or H (high), followed by priority 1 through 4. Shared stack is React, TypeScript, Recharts and optional Three.js. Native records require the FastAPI service and SQLite. Both editions require browser storage for assets. All checks are scoped, not exhaustive verification of every control.

Module and route | Local | Web | Working scope | Missing or broken and next action | Effort / priority | Coverage
---|---|---|---|---|---|---
#/Dashboard | WORKING | WORKING | Live counts, charts, search, quick create and recent edits | Activity is a snapshot. Add an audit log | M2 | Chrome
#/AI Assistant | CONFIGURATION REQUIRED | LOCAL ONLY | Manual prompt notes and optional qwen2.5:1.5b via Ollama | Single allowed model, short context. Add validation and streaming | H2 | Manual browser and live local API
#/Research Center | WORKING | WORKING | Source URLs, text imports, tags, project links and drafts | Add citation metadata and optional summaries | M2 | Web save
#/Social Intelligence | PARTIAL | PARTIAL | Filters, median charts, metric CSV | Live synchronization missing. Web uses samples only | H2 | Both browsers
#/Account Connections | PARTIAL | LOCAL ONLY | Setup guidance, manual metrics, CSV and JSON preview and undo | No OAuth. Build official consent and revocation | H2 | API and Chrome import
#/Content Performance | PARTIAL | PARTIAL | Same observations and comparisons as Social Intelligence | Add per-video history | M2 | Shared tests
#/Audience Intelligence | NOT IMPLEMENTED | NOT IMPLEMENTED | Hidden | Collect permitted aggregate reports first | H4 | Not run
#/Trend Radar | PARTIAL | PARTIAL | Manually recorded sources and dates | Add verified feeds and deduplication | M2 | Shared research code
#/Opportunity Finder | NOT IMPLEMENTED | NOT IMPLEMENTED | Hidden | Extend recommendations with demand evidence | H4 | Not run
#/Video Recommendations | PARTIAL | PARTIAL | Cohort medians, evidence, starter experiments, draft button | No trend score or forecast. Improve confidence calibration | H2 | Web draft
#/Experiment Tracker | PARTIAL | LOCAL ONLY | Hypothesis, variants, metric and result notes | Add structured observation links | M3 | Local create
#/Content Studio | WORKING | WORKING | CRUD, templates, script and captions, archive, duplicate, export | Duplicate and edit for variations. Add linked packages | M2 | Both browsers and API
#/Video Studio | LOCAL ONLY | LOCAL ONLY | FFprobe, preview, trim, resize, pad, compression and audio extraction | Trusted clips only. Add percent progress and queue | H3 | Real FFmpeg API
#/Design Studio | PARTIAL | PARTIAL | Canvas, two text layers, background, font, undo, redo, PNG and JPEG | Fixed layout. Add free positioning and brand kits | M2 | Web save and PNG
#/Audio Studio | LOCAL ONLY | LOCAL ONLY | Preview, volume, trim, MP3 and WAV via FFmpeg | Add waveform and more formats | M3 | Real FFmpeg API
#/Asset Library | WORKING | WORKING | IndexedDB previews, metadata, tags, project links, favorites and delete | 8 MiB limit. Add independent archive import | M2 | Web upload and favorite
#/Calendar | WORKING | WORKING | Monthly and weekly dates, scheduling, editing and CSV | No recurring reminders. Add recurrence rules | M2 | Web create, edit and reload
#/Social Media | PARTIAL | PARTIAL | Manual publishing queue and review | No automated posting. Keep explicit review | M2 | Navigation
#/Analytics | PARTIAL | PARTIAL | Consolidated into Dashboard and Social Intelligence | Retired duplicate destination. Add growth curves | M2 | Shared chart checks
#/Automations | PARTIAL | LOCAL ONLY | Manual predefined runs, enabled state, linked outputs | No scheduler or failure history. Add a durable job queue | H3 | Local task run
#/Clients | WORKING | LOCAL ONLY | Contact records, search, archive and projects | Basic text contacts. Add structured fields | M3 | Local create
#/Projects | WORKING | WORKING | Deadlines, linked items, progress and CRUD | Add project timeline | M1 | Both browsers and API
#/Finance | PARTIAL | LOCAL ONLY | Currency, monthly totals, income and expenses, chart and CSV | No conversion or reconciliation. Add date ranges | M3 | Local create
#/Tasks | WORKING | WORKING | CRUD, dates, completion and priorities | No recurrence. Share calendar rules later | M1 | Both browsers and API
#/Notes | WORKING | WORKING | CRUD, search, pins and associations | Plain text. Protect specialized notes from accidental changes | M1 | Both browsers and API
#/Study Center | PARTIAL | LOCAL ONLY | Flashcards, self-check, review dates and study tasks | Manual mastery. Add spaced repetition | M3 | Local create
#/AI Models | PARTIAL | LOCAL ONLY | Consolidated into Assistant selection and Health discovery | No model management. Add capability checks | H2 | Local API
#/Settings | WORKING | WORKING | Preferences and Appearance Studio | Browser-scoped graphics. No cloud processing | M1 | Both browsers
#/Backups | WORKING | LOCAL ONLY | Validated SQLite backups and safety copies | Excludes IndexedDB. Web export has no restore | H1 | Local API and Chrome
#/System Health | WORKING | LOCAL ONLY | Resource indicators and optional service discovery | GPU unavailable. Keep metrics honest | M1 | Local API

## Source and control review
- Inspected route dispatch, sidebar and search destinations, form handlers, edit modals, menus, activity, chart grouping, CSV downloads, settings, launchers, API handlers, import validation and restore. No separate context menus. Placeholder matches in input attributes provide hints. The old catch-all construction view and unavailable workflow count were replaced with filtered routing and a count of active projects.
- Fixed an early demo crash caused by rendering an account import form without provider metadata. Tested browser isolation by rejecting requests outside the test subpath. Disabled options include unapproved model choices, motion replay under reduced motion, actions during processing and cloud permission while offline.
- Manual research, experiments and business records reuse typed Note fields. The generic Notes editor exposes these records too. Workflows are manually invoked and produce local notes or tasks. Successful outputs are the only run history. No bank, external publishing, feed or unrestricted command integrations.
- Known limitations include single-tab editing, no transactional link between browser assets and workspace records, and an export-only web backup. Browser data loss, WebGL fallback, provider absence and real versus simulated coverage are described in the release checklist.
