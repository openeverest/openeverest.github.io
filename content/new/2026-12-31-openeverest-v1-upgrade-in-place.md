---
title: "OpenEverest 1 installations can now upgrade in place to OpenEverest 2"
date: 2026-12-31T15:59:31Z
draft: false
topics:
 - openeverest
 - upgrades
 - releases
link: https://openeverest.io/docs/2.0/upgrade/from_v1/upgrade_from_v1/
summary: The openeverest-v1-to-v2 tool upgrades OpenEverest 1.17 or later to OpenEverest 2 in place — databases keep running and keep their data.
---

With OpenEverest 2.0.0 generally available, the `openeverest-v1-to-v2` tool
upgrades OpenEverest 1.17 or later installations in place. Databases keep
running and keep their data, and accounts, access policies, backup storages
and schedules move with them.

The tool works in three steps. First it checks your installation and shows
what will change, before it changes anything. Then it replaces the OpenEverest
1 control plane — no database restarts, and you can still roll back at that
point. Finally it hands your databases over to OpenEverest 2 one at a time;
each one restarts once.

Before you start, plan around three things:

- **You can't roll back once the first database is handed over.** Start with
  a small one, and rehearse on a copy of your installation first.
- **Point-in-time recovery starts again.** OpenEverest 2 can't recover a
  database to a moment before its handover, or before its first backup under
  OpenEverest 2.
- **Some databases can't be upgraded as they are**: those that back up to
  Azure Blob Storage, MongoDB and PostgreSQL databases that back up to Google
  Cloud Storage, those monitored by PMM 2, and those with split-horizon DNS.
  Most have a workaround in the
  [upgrade assessment](https://openeverest.io/docs/2.0/upgrade/from_v1/assess/).

Other limits to know: OpenEverest 1 and 2 can't run in the same cluster;
pre-releases of OpenEverest 2 can't be upgraded to 2.0.0 — install 2.0.0 on a
fresh cluster instead; an instance's topology can't be changed after it is
created; and presets are created with `kubectl` or shipped with a provider —
in the UI you can only use them. See the rest in
[Known limitations](https://openeverest.io/docs/2.0/reference/known_limitations/).

You don't have to upgrade today. OpenEverest 1 stays supported as before
until 31 March 2027, moves to maintenance mode — security patches and
critical fixes only — from 31 March 2027, and reaches end of life on
31 December 2027.

To upgrade, follow
[Upgrade from OpenEverest v1](https://openeverest.io/docs/2.0/upgrade/from_v1/upgrade_from_v1/)
and read its [known issues](https://openeverest.io/docs/2.0/upgrade/from_v1/known_issues/).

<!-- release-key: openeverest/openeverest@v2.0.0 -->
