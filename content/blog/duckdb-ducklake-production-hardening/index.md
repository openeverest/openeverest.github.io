---
title: "Two production fixes for DuckDB and DuckLake"
date: 2026-12-14T18:00:00
draft: true
authors:
  - spron-in
tags:
  - blog
  - duckdb
  - ducklake
  - kubernetes
  - operations
summary: "Canceled queries now leave a DuckDB worker's queue promptly, and DuckLake status no longer depends on the first four operation Jobs Kubernetes returns."
---

The next useful step for DuckDB and DuckLake is not a bigger feature. It is tightening two failure paths that only become visible when an endpoint is busy or an Instance has a real operating history.

Both changes preserve the existing API. One fixes query cancellation at the DuckDB process boundary. The other removes a history-size assumption from DuckLake inventory and maintenance reconciliation.

{{< deck label="DuckDB and DuckLake production hardening" >}}

{{< deck/card id="query-cancellation" nav="Cancel queued queries" title="A canceled query should stop waiting" >}}

A DuckDB endpoint can admit several HTTP requests while one DuckDB process executes them serially. That is intentional: one process per worker keeps the connection model and credential setup simple.

The failure was in the wait before execution. A second request queued on the runner's mutex. Canceling that request changed its status, but the request itself could not observe the cancellation until the active query released the mutex.

The runner now uses context-aware admission. It still serializes execution, but a queued request can leave on client disconnect, explicit cancellation, or timeout. The active query remains isolated.

{{< deck/visual >}}
{{< deck/switcher label="Release comparison" >}}
{{< deck/option name="0.1.2" >}}
{{< deck/term title="canceling a queued request on the released image" >}}
$ cancel queued query
DELETE /api/v1/queries/old-queued  [[202]]

$ after one second
queued_still_waiting_after_1s=[[yes]]
queued_state_during_wait=[[canceling]]

$ release the active request
DELETE /api/v1/queries/old-active  [[202]]
queued_request_http_after_active_release=[[409]]
{{< /deck/term >}}
{{< /deck/option >}}
{{< deck/option name="Candidate" >}}
{{< deck/term title="the same sequence after the upgrade" >}}
$ state before cancellation
queued_state_before_cancel=running

$ cancel queued query
DELETE /api/v1/queries/candidate-queued  [[202]]
queued_request_http=[[409]]
cancel_to_terminal_ms=[[290]]
queued_state_after_cancel=[[canceled]]

$ continue using the endpoint
post_cancel_query_http=[[200]]
result={"columns":["answer"],"rowCount":1,"rows":[{"answer":42}]}
queries_active=[[0]]
{{< /deck/term >}}
{{< /deck/option >}}
{{< /deck/switcher >}}
{{< /deck/visual >}}

{{< deck/example >}}
{{< deck/code name="Behavior" lang="text" note="The worker still executes one DuckDB command at a time. Only admission to that process changed." >}}
HTTP query admitted
    |
    +-- runner available -> execute
    |
    +-- runner busy ------> wait for execution or context cancellation
                               |
                               +-- canceled/timed out -> return immediately
{{< /deck/code >}}
{{< /deck/example >}}

The 290 ms is a single validation run, not a latency benchmark. The important property is bounded by cancellation and HTTP handling rather than the remaining lifetime of the active SQL query.

{{< /deck/card >}}

{{< deck/card id="operation-history" nav="Operation history" title="Inventory must survive more than four Jobs" >}}

The DuckLake provider runs inventory and maintenance through Kubernetes Jobs. A controller limit of four was intended to keep observation small. It created a correctness dependency instead: the newest relevant Job or its report Pod could sit outside that initial result.

For inventory, that could publish a stale or failed state despite a newer successful report. For maintenance, it could leave destructive execution blocked because the controller did not see a successful dry-run report.

The provider now evaluates all Jobs and Pods matching the Instance, operation, and revision. Inventory still selects the newest terminal observation by creation time. Maintenance still accepts only a decoded, revision-matched, successful report.

{{< deck/visual >}}
{{< deck/term title="seven matching inventory Jobs, with the latest report valid" >}}
$ kubectl get jobs \
    -l ducklake.openeverest.io/operation=inventory,\
ducklake.openeverest.io/revision=$revision
[[7]] matching jobs

$ inspect the published connection contract
inventory_state=[[available]]
inventory_tables=[[23]]
inventory_snapshots=[[41]]
instance_phase=[[Provisioned]]
{{< /deck/term >}}
{{< /deck/visual >}}

{{< deck/example >}}
{{< deck/code name="Safety boundary" lang="text" note="Removing the four-item cap did not relax report validation." >}}
matching Instance + operation + revision
    |
    +-- latest terminal Job governs inventory status
    |
    +-- maintenance requires:
          kind + revision match
          decoded bounded report
          successful report or destructive run
{{< /deck/code >}}
{{< /deck/example >}}

Kubernetes already bounds CronJob history for normal operation. Removing the client-side limit means an old, manually created, or temporarily accumulated Job cannot silently determine the result by being in the first page returned by the API.

{{< /deck/card >}}

{{< deck/card id="upgrade" nav="Upgrade" title="Existing objects survive the rollout" >}}

Neither fix needs a new flag or a new object.

The DuckDB endpoint created before the candidate rollout kept the same resource and generation, rolled to the candidate runtime image, and reached `Ready` with one replica. Its connection still served `SELECT 42`.

The DuckLake validation upgraded from provider `0.1.0` to the candidate. The `Instance` kept its UID and `Provisioned` phase, and its published inventory remained available.

{{< deck/visual >}}
{{< deck/term title="state after both candidate rollouts" >}}
$ DuckDB endpoint
endpoint_generation=1
observed_generation=1
ready_replicas=[[1]]
post_cancel_query_http=[[200]]

$ DuckLake Instance
released_provider_image=...:0.1.0
released_phase=Provisioned
candidate_phase=[[Provisioned]]
instance_uid_preserved=[[yes]]
inventory_tables_after_upgrade=[[23]]
{{< /deck/term >}}
{{< /deck/visual >}}

{{< /deck/card >}}

{{< /deck >}}

## What did not change

- A worker still executes one DuckDB command at a time.
- Query timeouts, row limits, memory limits, and concurrency quotas are unchanged.
- A DuckLake report must still be bounded, valid JSON, and matched to the exact operation revision.
- A maintenance report does not authorize cleanup when storage or recovery capabilities are unsafe.

These are small changes in implementation size and important changes in failure behavior: cancellation is no longer hostage to another query, and provider status is no longer hostage to list history.
