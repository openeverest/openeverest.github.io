---
title: "Plugin Hub adds core discovery, namespace-aware installs, and chart escape hatches"
date: 2026-12-29T18:47:14Z
draft: false
topics:
 - plugin-hub
 - openeverest
 - releases
link: https://github.com/openeverest/plugin-hub/releases/tag/v0.4.0
summary: Plugin Hub v0.4.0 finds the OpenEverest core through the extension contract, installs extensions into core's namespace, adds extraEnv/extraVolumes/extraVolumeMounts chart options, and fixes missing catalog icons.
---

Plugin Hub v0.4.0 changes how extensions find and talk to the OpenEverest core, adds the chart's missing escape hatches, and fixes the broken catalog icons:

- **Extensions discover core through the extension contract, not a hard-coded v1 address.** The backend now reads `OPENEVEREST_URL` and `OPENEVEREST_NAMESPACE` (chart values `openeverest.url` and `openeverest.namespace`) — the names the extension contract defines. Previously the hub fell back to v1's `http://everest.everest-system.svc.cluster.local:8080`, an address no v2 install has. An empty URL now means core is reached at `http://openeverest-server.<core namespace>`.
- **One-click installs land in core's namespace.** A catalog entry without `install.helm.namespace` used to install into `everest-system`, v1's namespace. Fresh v2 installs run in `openeverest-system` and migrated ones in `everest-system`, so the hub can assume neither: an entry without a namespace now installs into core's namespace (`openeverest.namespace`, else the hub's own), and a namespace the entry names is honoured. Every install and upgrade passes the chart `openeverest.url` and `openeverest.namespace`, so the deployed extension knows where core is.
- **The copy-paste Helm commands match one-click install.** The `helm install` and `helm upgrade` commands shown in the UI now use the same namespace as one-click install — the catalog's when it names one — and append `--set openeverest.url=… --set openeverest.namespace=…` after the entry's default values. When the hub can't say where core is, the command shows `-n <openeverest-namespace>` instead of guessing. `GET /api/installer` now reports where the hub finds core, for every user, even with the installer disabled.
- **The chart adds `extraEnv`, `extraVolumes`, and `extraVolumeMounts`.** The standard escape hatch for settings the chart has no value for. The case that prompted it: the hub trusts only the system's certificate authorities, so with TLS on core's server and a private CA it could not call core over `https`. A cluster that needs it can now mount the CA and set `SSL_CERT_DIR` (the values file ships a cert-only Secret mount example) without maintaining a fork. All three default to `[]`.
- **Catalog icons render again.** Since core alpha.2, every proxy request needs a token — and an `<img>` tag cannot send one, so every plugin icon came back a 401, on the hub page and in core's provider lists alike. The hub now serves icons inline as `data:` URIs in `/api/catalog` and `/api/summary`, fetched in parallel at startup and cached; a response waits at most 3 seconds for icons it has not fetched yet. Icons that are missing, not an image, or over 128 KB are left out, and the placeholder is drawn instead.

To learn more, visit the [release notes](https://github.com/openeverest/plugin-hub/releases/tag/v0.4.0).

<!-- release-key: openeverest/plugin-hub@v0.4.0 -->
