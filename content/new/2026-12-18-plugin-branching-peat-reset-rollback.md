---
title: "You can now reset and roll back PEAT branches natively"
date: 2026-12-18T12:12:18Z
draft: false
topics:
 - branching
 - peat
 - releases
link: https://github.com/solanicaio/plugin-branching/releases/tag/v0.2.3
summary: The OpenEverest branching plugin can now reset PEAT branches and roll them back to metadata-only restore points, capability-gated on the PEAT provider's repoint contract.
---

The branching plugin now exposes native branch reset and rollback for PEAT-engine Instances. Reset, metadata-only restore points, and Rollback all run through the existing branching operations — no separate tooling, no manual PEAT calls.

Restore points record PEAT time and LSN metadata rather than copying data, so they are cheap to create and precise to roll back to. Operations poll the provider connection Secret and never touch PEAT control endpoints directly, and stale restore-action data is cleared on reset and vice versa.

The operations are capability-gated: the UI and backend advertise them only when the PEAT provider publishes `capabilities.repoint`, and Promote stays explicitly unavailable because PEAT refuses an arbitrary branch as an in-place restore source. Upgrade note: Helm never upgrades CRDs — apply the chart's CRDs before `helm upgrade`, as covered in the release notes.

To learn more, visit the [plugin-branching v0.2.3 release notes](https://github.com/solanicaio/plugin-branching/releases/tag/v0.2.3).

<!-- release-key: solanicaio/plugin-branching@v0.2.3 -->