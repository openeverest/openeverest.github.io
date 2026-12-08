---
title: "User Management adds DuckLake endpoint access identities"
date: 2026-12-07T19:58:45Z
draft: false
topics:
 - openeverest
 - security
 - releases
link: https://github.com/openeverest/plugin-user-management/releases/tag/v0.2.10
summary: The User Management plugin now provisions scoped access identities for DuckLake endpoints — curated read, readWrite, and admin roles, generated API credentials, and reconciled access-grant Secrets that are cleaned up automatically.
---

The User Management plugin's v0.2.10 release closes the identity side of the
DuckLake endpoint access contract: instead of copying catalog or object-store
credentials around, DuckLake endpoints now get a full OpenEverest identity
lifecycle.

- **Curated endpoint roles.** Each DuckLake endpoint gets three ready-made
  roles — `read`, `readWrite`, and `admin` — so you grant access by intent
  rather than by hand-built policies.
- **Scoped credentials.** Assigning a role generates scoped API credentials
  and reconciles redaction-safe access-grant Secrets, keeping the underlying
  catalog and object-store credentials out of the grants themselves.
- **No stale grants.** When a user or a role is removed, the plugin removes
  the corresponding grants too, so endpoint permissions do not outlive the
  identities they were created for.
- **Access tab.** DuckLake endpoints now appear in the Access tab, so you can
  see and manage endpoint access from the same place as the rest of your
  access control.

Contributed by [@spron-in](https://github.com/spron-in).

To learn more, visit the
[release notes](https://github.com/openeverest/plugin-user-management/releases/tag/v0.2.10).

<!-- release-key: openeverest/plugin-user-management@v0.2.10 -->