---
title: "DuckLake provider adds complete job history visibility and fixes role credential access"
date: 2026-12-17T17:14:56Z
draft: false
topics:
  - ducklake
  - openeverest
  - releases
link: https://github.com/openeverest/provider-ducklake/releases/tag/v0.1.1
summary: The DuckLake provider now reports the complete job history for its operations and resolves the issue that blocked CloudNativePG from reading DuckLake role credentials.
---

The OpenEverest DuckLake provider has two updates for operators: it now
exposes the complete history of its jobs, and it fixes the credential path
that previously blocked CloudNativePG from reading DuckLake role
credentials.

**Complete job history.** The provider's operations view previously showed
only a partial record of its running and finished jobs, making it hard to
audit what the provider had done and when. The observe layer now captures
every job in the provider's history, so you can inspect past ingests,
exports, and maintenance runs directly rather than reconstructing them from
logs.

**Reliable credential access for CloudNativePG.** In the previous release,
CloudNativePG instances could not read the DuckLake role credentials the
provider provisions, breaking connections that depended on those roles.
The provider now mounts and exposes those credentials correctly, so
CloudNativePG-backed workloads authenticate against DuckLake roles without
manual intervention.

Both fixes are available in the DuckLake provider release
[0.1.1](https://github.com/openeverest/provider-ducklake/releases/tag/v0.1.1),
shipped for `linux/amd64` and `linux/arm64`. To learn more, visit the
[provider-ducklake repository](https://github.com/openeverest/provider-ducklake).

<!-- release-key: openeverest/provider-ducklake@v0.1.1 -->