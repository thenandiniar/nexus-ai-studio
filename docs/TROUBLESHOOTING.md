# Troubleshooting
- Missing packages or site files — run setup.bat online. Check Python and npm on PATH.
- Browser did not open — visit http://127.0.0.1:8765/ and run diagnostics.bat. Check logs/server.log under the data folder. If another app uses this port, choose a free NEXUS_PORT. Never kill an unrelated process.
- Empty workspace — check the data path in Settings before editing or restoring. Reload stale tabs after changes.
- Storage error — check free space and write permissions. Preserve the original database. Validate a known backup before restoration.
- Ollama unreachable or FFmpeg missing — manual editing still works. No installation required for this release.
- Stop cannot identify the server — check the configured folder and port. The launcher declines to stop an unverified process.
