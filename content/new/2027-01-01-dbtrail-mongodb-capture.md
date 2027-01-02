---
title: "DBTrail introduces experimental MongoDB change-data capture"
date: 2027-01-01T04:27:23Z
draft: false
topics:
 - dbtrail
 - mongodb
 - releases
link: https://github.com/dbtrail/dbtrail/releases/tag/v0.179.0
summary: DBTrail can now copy MongoDB collections to typed Parquet files, capture changes through elections and sharded clusters, and serve the copy to SQL, PostgreSQL, Grafana, and Metabase clients.
---

DBTrail v0.179.0 introduces experimental support for MongoDB change-data capture. A new `bintrail-mongo` baseline copies your collections into typed Parquet files, and the change capture continuously records MongoDB updates into the index — giving the MongoDB copy the same queryable, time-travelable treatment DBTrail already gives PostgreSQL and MySQL.

The capture is built for real production topologies: it keeps tracking changes through replica-set elections, node restarts, and sharded clusters. Updates are stored efficiently too — for a document update, only the fields that actually changed are kept, not the whole document before-state.

Because the copy speaks SQL, you can query MongoDB data from tools that never spoke to MongoDB: run SQL directly on the copy, connect Grafana and Metabase dashboards to it, or serve it to PostgreSQL clients as if it were a PostgreSQL database. And when you need to undo a change, DBTrail writes the `mongosh` script that reverts it.

MongoDB support is experimental in this release. To learn more, visit the [v0.179.0 release notes](https://github.com/dbtrail/dbtrail/releases/tag/v0.179.0).

<!-- release-key: dbtrail/dbtrail@v0.179.0 -->
