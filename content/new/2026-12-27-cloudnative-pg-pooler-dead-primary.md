---
title: "CloudNativePG pooler now drops connections to a dead primary"
date: 2026-12-27T12:25:58
draft: false
topics:
 - postgresql
 - high-availability
 - releases
link: https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.5.2
summary: The CloudNativePG connection pooler gives up on connections to a lost primary in about 15 seconds instead of hanging clients for many minutes.
---

The CloudNativePG provider's connection pooler now gives up on a silent connection to a dead primary after about 15 seconds, instead of holding it open.

When a primary disappears without closing its connections — a lost node or a force-deleted pod — PgBouncer used to keep the dead connections while failover finished in seconds. Clients on those connections hung for around 15 minutes, and new connections were refused with `query_wait_timeout`, even while the Instance reported Ready. No data was lost, but applications stalled for the duration.

The pooler now sets TCP keepalive and user-timeout parameters — `tcp_keepidle`, `tcp_keepintvl`, `tcp_keepcnt`, and `tcp_user_timeout`. In live testing, the longest client pause during a forced primary loss dropped from 15 minutes 45 seconds to under 30 seconds, with no confirmed writes lost. The settings reach running pooler pods without a restart; existing connections keep the old behaviour until they are reopened.

To learn more, visit the [release notes](https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.5.2).

<!-- release-key: openeverest/provider-cloudnative-pg@v0.5.2 -->
