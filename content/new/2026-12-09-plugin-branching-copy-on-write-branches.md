---
title: "Branching plugin can now branch instances on copy-on-write timelines"
date: 2026-12-09T16:54:15Z
draft: false
topics:
 - branching
 - postgresql
 - releases
link: https://github.com/solanicaio/plugin-branching/releases/tag/v0.2.2
summary: The branching plugin (v0.2.2) can now create instance branches on copy-on-write timelines, giving instant, storage-efficient database branches.
---

The branching plugin (v0.2.2) can now branch instances on copy-on-write timelines, letting you create new database branches instantly without physically duplicating the source data. A branch shares the timeline's underlying storage and materializes only the pages it modifies, so spinning up an isolated copy for development, testing, or preview environments takes seconds instead of a full restore.

Because branches are cheap, teams can give every pull request, migration rehearsal, or analytics experiment its own live copy of production-sized data while paying only for the delta.

The v0.2.2 image is published for `linux/amd64` and `linux/arm64`. If you are upgrading an existing Helm installation, apply the bundled CRDs first — Helm never upgrades CRDs on its own. To learn more, visit the [v0.2.2 release notes](https://github.com/solanicaio/plugin-branching/releases/tag/v0.2.2).

<!-- release-key: solanicaio/plugin-branching@v0.2.2 -->
