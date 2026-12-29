---
title: "MongoDB Explorer: working delegated permissions, verified TLS, and correct query results"
date: 2026-12-28T14:41:03Z
draft: false
topics:
 - plugins
 - mongodb
 - security
 - releases
link: https://github.com/openeverest/plugin-mongodb-explorer/releases/tag/v0.1.21
summary: MongoDB Explorer v0.1.21 restores access for users with delegated permissions, verifies instance TLS CAs, returns correct query results, and survives failing namespaces.
---

The MongoDB Explorer plugin v0.1.21 ships a hardening and correctness batch,
and now requires OpenEverest 2.0.0-alpha.2 or later (stay on 0.1.20 if you run
an older version).

What's fixed:

- **Delegated permissions.** Permissions are declared in the format alpha.2
  reads, so users with delegated permissions can open instances again.
- **Correct query results.** Queries no longer return wrong data.
- **Verified TLS.** TLS connections now verify the instance's CA, connections
  are shared rather than rebuilt per query, and errors return proper status
  codes instead of opaque failures.
- **Namespace resilience.** One failing namespace no longer breaks the whole
  instance list.
- **A calmer UI.** The interface can refresh and retry, and cancels outdated
  queries so stale results never overwrite fresh ones.

The default memory limit for the plugin is also raised to 256Mi (was 128Mi) to
match its real-world footprint. To learn more, visit the
[release notes](https://github.com/openeverest/plugin-mongodb-explorer/releases/tag/v0.1.21).

<!-- release-key: openeverest/plugin-mongodb-explorer@v0.1.21 -->
