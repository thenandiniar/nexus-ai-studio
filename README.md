<p align="center"><img src="docs/branding/banner.svg" width="100%" alt="NEXUS AI Automation Studio • Spider Protocol"></p>

# NEXUS AI Automation Studio

[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_NEXUS-e50914?style=for-the-badge)](https://thenandiniar.github.io/nexus-ai-studio/) **[Open the interactive demo](https://thenandiniar.github.io/nexus-ai-studio/)**

**Plan a tutorial, build its thumbnail and compare the results in a private creator workspace.** Start with a research note, turn it into a script, schedule the draft, then compare video performance using your own exports. Core editing runs without an AI account.

[Quick start](#quick-start) · [User guide](docs/USER_GUIDE.md) · [Feature matrix](docs/FEATURE_MATRIX.md) · [Web demo](#web-demo) · [Report a bug](../../issues/new?template=bug_report.yml) · [Request a feature](../../issues/new?template=feature_request.yml)

![Windows](https://img.shields.io/badge/Windows-local-18191f) ![Python](https://img.shields.io/badge/Python-3.13-3776ab) ![FastAPI](https://img.shields.io/badge/FastAPI-API-009688) ![SQLite](https://img.shields.io/badge/SQLite-storage-145e88) ![React](https://img.shields.io/badge/React-19-127b99) ![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6) ![Three.js](https://img.shields.io/badge/Three.js-WebGL-191919) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-036c95) ![FFmpeg](https://img.shields.io/badge/FFmpeg-optional-307b35) ![Ollama](https://img.shields.io/badge/Ollama-optional-424242)

![Dashboard showing synthetic sample records](docs/screenshots/release/dashboard.png)

## Try a workflow

1. Save a source URL in Research Center and choose **Create idea**.
2. Add a script outline and schedule it from Calendar. Link a project to see its tasks and progress.
3. Create a 1280 × 720 thumbnail or square slide. Download PNG or JPEG.
4. After publishing manually, import measured performance on Windows. Inspect comparable videos before planning another experiment.

<details><summary>Preview the sample workspace</summary>

![Demo walkthrough using synthetic records](docs/screenshots/release/preview.gif)

</details>

| Social intelligence | Design Studio |
| --- | --- |
| ![Synthetic comparison](docs/screenshots/release/analytics.png) | ![Canvas editor](docs/screenshots/release/design-studio.png) |
| [Calendar](docs/screenshots/release/calendar.png) | [Projects](docs/screenshots/release/projects.png) |
| [Content Studio](docs/screenshots/release/content-studio.png) | [Mobile dashboard](docs/screenshots/release/mobile.png) |

## Editions

| Capability | Windows personal edition | Web demo |
|---|---|---|
| Dashboard, tasks, projects, notes, calendar | SQLite | Browser storage |
| Research, content drafts, manual publishing queue | Yes | Yes |
| Design files and library | Browser IndexedDB | Browser IndexedDB |
| YouTube and Instagram analysis | CSV, JSON or manual observations | Optional synthetic data |
| Recommendations | Comparable organic observations or starter ideas | Sample evidence or starter ideas |
| FFmpeg clip tools and Ollama chat | Optional local software | Unavailable |
| Client, finance, flashcard and experiment records | Basic | Unavailable |
| Backups | SQLite snapshots and restore | Downloadable JSON export only |

No sign-in, automatic social synchronization or direct publishing. Recommendations rank observed medians and offer experiments. They cannot predict virality. [Read the metric definitions](docs/METRIC_DEFINITIONS.md).

## Quick start

**Windows** · Download the source using **Code → Download ZIP** and extract it to a writable directory. Install Python 3.13 with pip and Node.js 24 LTS with npm. Select a private writable data folder using the NEXUS_DATA environment variable if the default D-drive location is unsuitable.

1. Double-click **setup.bat** once while online. It builds the frontend and installs pinned Python packages in a virtual environment.
2. Double-click **start.bat**. Open http://127.0.0.1:8765/ if the browser does not open.
3. Use **backup.bat** for a snapshot and **stop.bat** to stop NEXUS.

No paid keys required. After setup the Windows core runs offline. Use a current browser with WebGL 2 for 3D, or select Graphics Off. No dedicated GPU required for manual editing. Optional chat requires a running local Ollama instance with qwen2.5:1.5b already installed and sufficient free memory. Choose it explicitly in AI Assistant. The application does not download models. FFmpeg and FFprobe on PATH enable local clip tools.

[Installation and configuration](docs/INSTALLATION.md) · [Backup and restore](docs/BACKUP_RESTORE.md) · [Troubleshooting](docs/TROUBLESHOOTING.md)

## Web demo

Run these commands inside the frontend folder to build the static edition locally.

~~~sh
npm ci
npm run build:demo
python -m http.server 4173 --bind 127.0.0.1 --directory web-dist
~~~

Open http://127.0.0.1:4173/ and choose **Explore sample workspace** or **Start empty workspace**. Use fictional information only. Export before reset. Browser storage can disappear and is shared by pages on the same origin. [Deployment guide](docs/DEPLOYMENT.md)

## Architecture

~~~mermaid
flowchart LR
  UI[React workspace] --> Adapter{Build mode}
  Adapter -->|Windows| API[FastAPI on loopback]
  API --> DB[(SQLite)]
  API --> Tools[Optional Ollama and FFmpeg]
  Adapter -->|Static demo| Browser[Browser records]
  UI --> Library[(IndexedDB designs and assets)]
  UI --> Scene[Lazy Three.js scene or SVG]
~~~

| Layer | Tools |
| --- | --- |
| Interface | React, TypeScript, Tailwind CSS, Lucide, Recharts |
| Rendering | Three.js, Canvas, SVG |
| Local services | Python, FastAPI, Uvicorn, SQLite, Alembic |
| Quality | Pytest, Playwright, GitHub Actions configuration |

## FAQ

**Can I use NEXUS without a subscription?** Yes. Research, editing, planning, analytics imports and templates work without a model.

**Does the database backup include uploaded files?** No. Save original media and exported designs independently. See [privacy](PRIVACY.md).

**Where are the unfinished tools?** See the [audit](docs/FEATURE_AUDIT.md) and [roadmap](ROADMAP.md). Planned routes are excluded from navigation.

## Project

Maintainer · [@thenandiniar](https://github.com/thenandiniar) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Dependency credits and licenses](docs/DEPENDENCIES.md)

Licensed under the [MIT License](LICENSE). Third-party packages retain their respective licenses. The mechanical spider and web are generated procedurally.

If this workflow helps you create, consider starring the repository.
