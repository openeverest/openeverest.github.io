---
title: "MariaDB provider reaches 1.0 with clearer credential Secrets"
date: 2026-12-31T15:21:15Z
draft: false
topics:
 - mariadb
 - extensions
 - releases
link: https://github.com/openeverest/provider-mariadb/releases/tag/v1.0.0
summary: The MariaDB provider is generally available for OpenEverest 2; upgrading from 0.4.x renames your password Secrets and requires a fresh install.
---

The MariaDB provider reaches 1.0 today, built against the generally
available OpenEverest 2.0.0 core. The 0.5.x line that preceded it carries the
changes you need to plan for when moving from an OpenEverest 1-era
installation:

- **Fresh installs only.** v0.5.0 needs OpenEverest 2.0.0-rc.1 or later, and
  there is no in-place upgrade from 0.4.x. To move your data, load a
  `mariadb-dump` into a new Instance.
- **Password Secrets are renamed.** They are now
  `<instance>-credentials` and `<instance>-credentials-root`, replacing the
  `everest-secrets-<instance>` names, and the old names are no longer read.
  To start an Instance on volumes that 0.4.x retained, copy both Secrets to
  their new names first. Applications should read the connection Secret,
  which is unchanged in purpose.
- **Topology is explicit.** An Instance with a `proxy` component must now
  name its topology.

To learn more, visit the
[1.0.0 release notes](https://github.com/openeverest/provider-mariadb/releases/tag/v1.0.0).

<!-- release-key: openeverest/provider-mariadb@v0.5.0 -->
<!-- release-key: openeverest/provider-mariadb@v1.0.0 -->
