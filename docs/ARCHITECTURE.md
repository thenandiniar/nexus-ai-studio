# Architecture
A single Uvicorn process on IPv4 loopback serves FastAPI JSON routes and static React assets with hash navigation. Same-origin requests, Host validation, a custom mutation header, no CORS and a local content policy limit browser access. No authentication or encryption layer. Use only on a trusted computer. Other local processes can access the API.

backend/store.py owns paths, validation, revision 1 and recovery. SQLAlchemy and Alembic Operations apply schema changes under SQLite user_version. The runtime uses parameterized sqlite3 queries, JSON records with typed Pydantic fields, project references checked under a process lock and one preferences row. New revisions must back up first, migrate transactionally and preserve compatible restore readers.

backend/main.py handles HTTP, exports and health. backend/launcher.py controls startup with a Windows byte lock and a local shutdown signal. frontend/src/main.tsx computes charts and search from a complete server snapshot. Intended for one editor and modest collections. Concurrent edits are last-write-wins. No worker, remote sync or external publication.
Revision 2 adds batches and observations via Alembic Operations. The composite key separates platform, account, window, external ID and day. JSON holds classifications and measured values.

## Editions
The build flag is Vite mode demo. frontend/src/edition.ts implements the browser adapter for structured records using a namespaced localStorage entry. The local build uses same-origin HTTP. Both use IndexedDB for small media and editable designs. Lazy rendering has no access to business records. Development tools, local endpoints and the SQLite database are unnecessary for serving the isolated demo. Only web-dist is uploaded.

Local assistant_api and media_api expose bounded, loopback-only requests. Chat uses a fixed local destination and a single inference gate. Clip processing caps inputs, chooses fixed demuxers and subprocess arguments, checks disconnects and uses temporary files. New specialized records reuse existing Note fields. No migration for these additions.
