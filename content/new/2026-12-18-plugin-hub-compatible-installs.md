---
title: "Plugin Hub now installs the newest release your cluster supports"
date: 2026-12-18T11:11:40Z
draft: false
topics:
 - plugin-hub
 - plugins
 - releases
link: https://github.com/openeverest/plugin-hub/releases/tag/v0.2.0
summary: Plugin Hub v0.2.0 checks every catalog release against the OpenEverest versions a cluster actually accepts, keeps compatibility acknowledgements until the contract moves, updates itself from its own UI, and runs under restricted pod security.
---

Plugin Hub v0.2.0 makes extension installs compatibility-aware. OpenEverest now publishes the range of extension builds it accepts on its CRDs, and extension charts carry the OpenEverest version they were built against. The Hub reads the accepted range from your cluster, checks every catalog release against it, and offers the newest release that actually works — not simply the channel head. Right before Helm runs, it pulls the chart and verifies the chart's own stamp, refusing an incompatible release with the OpenEverest version it needs and the newest one that fits, unless you explicitly acknowledge the incompatibility.

Acknowledgements are durable, not per-click. An acknowledgement names the OpenEverest release it was given on and holds while that release lies within the cluster's accepted range — surviving the patch releases that keep the contract and expiring with the first release that changes it. The core chart can also pre-acknowledge extensions itself, via the `openeverest.io/acknowledged-extensions` list on its CRDs; the Hub honors that list and installs the covered releases with a notice instead of a refusal.

Admins can now update a bundled Plugin Hub straight from its own drawer. The upgrade reuses the release's values and changes only the `plugin-hub.image.tag`, offers only image releases the running chart supports, and drains the server on SIGTERM so the upgrade that replaces the pod records its result. A related fix stops the Hub from offering to install a second copy of itself when it runs as a subchart of the OpenEverest chart.

Finally, the chart now runs under the Kubernetes restricted Pod Security Standard and OpenShift's `restricted-v2` SCC: the pinned user and group IDs are gone — the image's own user is used, with seccomp `RuntimeDefault` — and the installer pins the required SCC on clusters that support it.

To learn more, visit the [Plugin Hub v0.2.0 release notes](https://github.com/openeverest/plugin-hub/releases/tag/v0.2.0).

<!-- release-key: openeverest/plugin-hub@v0.2.0 -->