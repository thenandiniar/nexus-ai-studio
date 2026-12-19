# Maintenance
No coding assistant is required. Read AGENTS.md and PROJECT_STATUS.md. Stop the normal server. Run setup.bat after dependency changes. For UI edits run npm.cmd run build inside frontend and refresh the local site. Restart after Python changes.

From the root run backend\.venv\Scripts\python.exe -m pytest backend -q after building. From frontend run node smoke.mjs with installed Chrome and port 8791 available. Tests create separate disposable folders under .cache. Browser tests suppress automatic opening, block external page requests and write scratch screenshots under .cache.

For upgrades review release notes and licenses, update one dependency group at a time in an isolated copy, freeze the clean environment into backend/requirements.txt, retain frontend/package-lock.json, run scripts/inventory.py with the virtual environment from the root and repeat all tests. Back up before migrating.

Local chat supports explicit selection of one installed model. Keep credentials outside browser builds. Keep errors recoverable and preserve drafts. Add no automatic cloud fallback. Evaluate Eco, Balanced, Performance and Automatic resource limits before exposing controls.

## Spider Protocol rendering
Appearance.tsx owns visual preferences, presentation, intro and pointer tilt. Hero stays mounted during navigation. IntersectionObserver lazy-loads scene.ts when the viewport is first visible. One renderer manages lights, perspective, interaction, visibility, cleanup and quality. MechanicalSpider.ts bakes static pieces by material within each rigid group and rotates the eight leg assemblies. environment.ts generates the seeded skyline, buffered web, dust and pulse. There are no external models, textures, fonts or CDNs. Native dialogs pause drawing. The static mark survives an unavailable or lost context. Reload after a context loss to retry.

Run npm.cmd ls --depth=0 and npm.cmd run build from frontend. Run node smoke.mjs for the application workflow, then node visual.mjs for the synthetic isolated Chrome visual suite on port 8794. PREVIEW=1 additionally captures a screencast through Chrome and existing FFmpeg. Generated MP4s remain ignored by Git. The forced SwiftShader option applies to the visual test process only. Use a regular browser on the target laptop for GPU validation.

Balanced produced 52 calls and 11,316 triangles, Cinematic 52 and 12,060, Eco 50 and 4,860. Point totals include nodes and city windows. One short SwiftShader sample recorded 76 frame events spanning 2,791 ms, about 27 intervals per second. This is a local software sample. No hardware FPS, GPU load, thermal or VRAM measurements. Optimize further by profiling individual leg draws, reducing per-frame debug writes and splitting chart code if initial load becomes an issue. No inference or render job signals exist to integrate yet.
