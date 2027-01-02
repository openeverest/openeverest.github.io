---
title: "DBTrail adds server groups, reporting over deleted rows, and reliability improvements"
date: 2027-01-01T04:27:23Z
draft: false
topics:
 - dbtrail
 - postgresql
 - mysql
 - releases
link: https://github.com/dbtrail/dbtrail/releases/tag/v0.179.0
summary: DBTrail v0.179.0 lets one SQL statement read the same tables across several servers, keeps purged rows available for reporting, and ships a batch of reliability fixes for PostgreSQL, MySQL, and Kubernetes deployments.
---

DBTrail v0.179.0 adds **server groups**: you can now run a single SQL statement over several servers that hold the same tables, on the PostgreSQL port, the MySQL port, in the MCP `sql` tool, and in the SQL page in the browser. On PostgreSQL, server groups also work with newest-changes views and time travel.

Also new: **reporting over deleted rows**. A `baseline refresh --keep-deleted-rows` (and the matching `watch` daemon flag) retains rows that a purge deleted and sends them to the bucket, and the new `<table>_since(X)` view exposes them for reports — on PostgreSQL, the MySQL port, the SQL page, and via MCP. You can reach into older history, choose a fresh mode, or erase the kept rows for good.

The release also ships a batch of reliability and operational improvements:

- On an EFS-backed snapshots folder, a refresh no longer forces readers to re-read unchanged table files.
- A full read keeps the key index's working files in the working folder, and the guide now states how many whole snapshots to leave room for.
- Kubernetes upgrades replace the standby pod that waits, and a second history server on another node takes over the writes when the first node is lost.
- Copy-only connections get sharper: SQLAlchemy 2 reads table definitions, you can time-travel before the first change, and MySQL copy-only connections honor `BEGIN`, `COMMIT`, and `ROLLBACK`.
- The copy answers correctly after the source on a database nobody has written to, the first copy read after a router restart runs once instead of twice, and time travel refuses an unknown column instead of guessing.
- The OpenEverest plugin tab names the account in use, shows one full-read command, and wraps long commands.
- The `dbtrail` port names the PostgreSQL port on a fresh PostgreSQL installation, and server names refuse characters that do not display.

To learn more, visit the [v0.179.0 release notes](https://github.com/dbtrail/dbtrail/releases/tag/v0.179.0).

<!-- release-key: dbtrail/dbtrail@v0.179.0 -->
