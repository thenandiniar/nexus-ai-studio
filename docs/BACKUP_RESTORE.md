# Backup and recovery
Open Backups and click Create backup or double-click backup.bat. UTC-stamped SQLite snapshots live in D:\NexusData\backups by default. Click Validate to check integrity, schema and record relationships. Click a filename to download a copy. Snapshots include content, projects, tasks, notes and preferences. External files, models, code and unsaved changes are excluded.

Before restore, save edits and close other workspace tabs. Choose Restore beside the desired snapshot, check its name and confirm replacement. NEXUS validates the snapshot and writes a safety copy of current data before replacing rows in a transaction. To undo, restore that safety copy. Only use trusted NEXUS snapshots. No arbitrary file upload is supported.

Same-drive backups cannot protect against drive failure. Stop the server and copy the entire data folder to a private independent drive regularly. For migration, install the same release and point NEXUS_DATA at a copy of that folder. Keep originals until counts and attachments are verified. JSON and CSV are portable downloads, not restore formats. Protect them like the original data.
Revision 2 snapshots include imported social observations and batch history. Restoring a v0.1 database clears these observations. A safety backup is taken first.
