---
title: "User Management plugin delivers honest status reporting and stricter Secret access"
date: 2026-12-29T09:56:50Z
draft: false
topics:
 - user-management
 - security
 - releases
link: https://github.com/openeverest/plugin-user-management/releases/tag/v0.3.3
summary: User Management plugin v0.3.3 checks Secret access before creating a user, reports every user's errors in the status, and stops one bad user from blocking the rest.
---

The User Management plugin's latest release is a batch of reliability and access fixes, plus one change to check before you upgrade:

- **One change to grant before upgrading: creating a user from an existing Secret now requires `read` on `secrets`.** When you point a database user at an existing Secret (`passwordSecretRef`), through the API or the UI, the plugin now verifies the caller can read that Secret first. Grant `secrets, read` to anyone who creates users this way. Existing database users are unaffected.
- **The status reports every error, and one bad user no longer blocks the rest.** Reconciliation used to stop at the first failing user; each user's problem is now reported in the database status, and a failing one does not interrupt the others.
- **ClickHouse database owners become Ready again.** The plugin's `dbOwner` user on ClickHouse used to stay not-Ready and interrupt access while it was reconciled; it now reports Ready and stops getting in the way.
- **The API says when an instance isn't ready.** Calls against a database instance that is not ready now return a clear message instead of a cryptic failure.
- **ClickHouse 24.8 and 25.3 can't change a database's owner** — an engine limitation the database status now states plainly. Upgrade to ClickHouse 25.8 or later if you need owner changes.

To learn more, visit the [release notes](https://github.com/openeverest/plugin-user-management/releases/tag/v0.3.3).

<!-- release-key: openeverest/plugin-user-management@v0.3.3 -->
