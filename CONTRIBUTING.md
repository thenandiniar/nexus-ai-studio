# Contributing
Discuss the intended behavior in a sanitized issue before submitting changes. No license grant is implied. Preserve manual workflows and isolate all native services from the web build. Add a regression test and update the feature matrix.

Run npm ci, npm run build, npm run build:demo and node demo.mjs from frontend. Run python -m pytest backend from the repository root using the project environment. On Windows run node smoke.mjs from frontend after setup. Use disposable data and Chrome. Never attach actual exports, secrets or local logs.
