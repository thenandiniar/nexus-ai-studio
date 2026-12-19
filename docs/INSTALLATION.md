# Installation on Windows
After completing setup, open start.bat in the project folder. It checks the compiled interface and opens http://127.0.0.1:8765/ once the local server responds. Reopening start reuses the server. Closing a browser tab leaves the server active. Save edits and run stop.bat.

For a fresh copy, install 64-bit Python 3.13 with pip and Node 24 LTS with npm. Confirm python resolves to 3.13. Copy source and both lockfiles, excluding .venv, node_modules and caches. Double-click setup.bat while online. It installs pinned Python packages and rebuilds the site with npm ci. No global packages needed. Start after the success message.

The default data folder is D:\NexusData. To change it, stop NEXUS, copy the entire folder and set the Windows user environment variable NEXUS_DATA to the new absolute path before reopening Explorer. Use NEXUS_PORT for a different port. .env.example documents names only. Choose a private, writable folder outside source control. Verify records before retiring the original copy.


If there is no D drive, configure NEXUS_DATA before first launch. Use a directory that only your Windows account can access. See [deployment](DEPLOYMENT.md) for the browser demo.
