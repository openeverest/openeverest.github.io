---
title: "CloudNativePG provider adds client certificate authentication, custom owner credentials, and service exposure"
date: 2026-12-02T18:24:41Z
draft: false
topics:
 - postgresql
 - security
 - connectivity
 - releases
link: https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.4
summary: PostgreSQL clusters can now authenticate clients with TLS certificates, expose the engine through LoadBalancer or NodePort services, and start with your own owner credentials.
---

The CloudNativePG provider's v0.4.4 release rounds out access to PostgreSQL
clusters — how clients prove who they are, how the owner's credentials are
chosen, and how the engine is reached from outside Kubernetes:

- **Client certificate authentication.** A new
  `spec.parameters.tls.clientCASecretName` names a Secret whose `ca.crt`
  PostgreSQL trusts as its `ssl_ca_file`, so clients can authenticate with
  TLS client certificates. The certificate source, including the client CA,
  is immutable after the cluster is created.
- **Bring your own owner credentials.** `spec.userSecretRef` now takes effect
  as the application owner's Secret: PostgreSQL bootstraps with that
  username and password, connection details point at the same Secret, and
  CloudNativePG keeps the owner's password in sync with it — so rotating the
  Secret rotates the owner's credentials. Previously the field was ignored
  and credentials were always generated. The Secret is validated before the
  cluster exists: it needs a non-empty `username` and `password`, and the
  username must be the cluster's owner.
- **Engine service exposure.** A first-class
  `spec.components.engine.service` block (ClusterIP, LoadBalancer, or
  NodePort, with annotations and source ranges) exposes PostgreSQL
  externally. Connection details are published for exposed services — with
  LoadBalancer the hostname follows the LB address — and conflicting
  configurations are rejected, including a warning when a LoadBalancer is
  created without source range restrictions.

To learn more, visit the
[release notes](https://github.com/openeverest/provider-cloudnative-pg/releases/tag/v0.4.4).

<!-- release-key: openeverest/provider-cloudnative-pg@v0.4.4 -->
