---
name: MongoDB (with transactions for money movement)
category: database
description: Schema design, indexes and multi-document ACID transactions in MongoDB/Mongoose.
tags: [mongodb, mongoose, database, transactions, ledger, nosql, mern, bank]
related: [database-design, api-security]
confidence: high
last_verified: 2026-12-03
---

# MongoDB
**Versions / compatibility:** MongoDB 6+ (transactions need a replica set), Mongoose 8.

## Purpose
Store application data reliably, including balances that must never drift.

## When to use
MERN apps, document-shaped data, and flexible schemas.

## Technical concepts
Embedding vs referencing, compound indexes, sessions/transactions, write concern `majority`, and decimal money.

## Recommended architecture
Use an append-only `transactions` (ledger) collection as the source of truth. Treat `accounts.balance` as a cached projection updated in the same DB transaction. Store money as integer minor units (paise), never as floats.

## Implementation patterns
```js
const session = await mongoose.startSession();
await session.withTransaction(async () => {
  const from = await Account.findOneAndUpdate(
    { _id: fromId, owner: userId, balance: { $gte: amount } },
    { $inc: { balance: -amount } }, { session, new: true });
  if (!from) throw new Error("INSUFFICIENT_FUNDS");
  await Account.updateOne({ _id: toId }, { $inc: { balance: amount } }, { session });
  await Ledger.create([{ from: fromId, to: toId, amount, idempotencyKey }], { session });
});
```

## Best practices
Use idempotency keys (a unique index) on transfers. Run `{ writeConcern: { w: "majority" } }`. Run `explain()` on hot queries.

## Security considerations
Strict schemas (`strict: true`, `sanitizeFilter`). Use least-privilege DB users and keep connection strings in env.

## Performance considerations
Index on `{ owner: 1 }` and `{ accountId: 1, createdAt: -1 }`. Keep transactions short. Paginate by range, not by `skip`.

## Common mistakes
Float money; read-modify-write balances outside a transaction (race conditions); running transactions on a standalone server.

## Testing methods
Use `mongodb-memory-server` with a replica set. Run concurrent-transfer tests and assert that total money is conserved.

## Related skills
database-design, api-security

## Official documentation
- https://www.mongodb.com/docs/manual/core/transactions/
- https://mongoosejs.com/docs/transactions.html

## GitHub references
- **[prisma/orm](https://github.com/prisma/orm)** — The Prisma ORM: write your application in TypeScript with human-readable queries instead of SQL. Host your database on Prisma Postgres and your app on Prisma Compute. <!-- repo:prisma/orm -->
  - Meta: TypeScript, license Apache-2.0, ★47,822; seen 2026-12-03; topics: cockroachdb, database, javascript, loggy-core, loggy-terminal, mariadb
  - Status: unverified lead — review before relying on it.
- **[dbeaver/dbeaver](https://github.com/dbeaver/dbeaver)** — Free universal database tool and SQL client <!-- repo:dbeaver/dbeaver -->
  - Meta: Java, license Apache-2.0, ★52,616; seen 2026-12-03; topics: ai, database, databricks, db2, dbeaver, erd
  - Status: unverified lead — review before relying on it.
- **[supabase/supabase](https://github.com/supabase/supabase)** — The Postgres development platform. Supabase gives you a dedicated Postgres database to build your web, mobile, and AI applications. <!-- repo:supabase/supabase -->
  - Meta: TypeScript, license Apache-2.0, ★115,823; seen 2026-12-03; topics: ai, alternative, auth, database, deno, embeddings
  - Status: unverified lead — review before relying on it.
- **[metabase/metabase](https://github.com/metabase/metabase)** — The easy-to-use open source Business Intelligence and Embedded Analytics tool that lets everyone work with data :bar_chart: <!-- repo:metabase/metabase -->
  - Meta: Clojure, license NOASSERTION, ★50,780; seen 2026-12-03; topics: analytics, bi, business-intelligence, businessintelligence, clojure, dashboard
  - Status: unverified lead — review before relying on it.
- **[netdata/netdata](https://github.com/netdata/netdata)** — Full-stack observability · Metrics · Logs · Traces · Flows · Topology · Infrastructure · APM · NPM · DBM · RUM · Synthetics · Cloud · AI SRE · OpenTelemetry · SNMP · NetFlow/IPFIX/sFlow · IPMI · Redfi <!-- repo:netdata/netdata -->
  - Meta: Go, license GPL-3.0, ★81,766; seen 2026-12-03; topics: ai, anomaly-detection, dashboard, data-visualization, database, devops
  - Status: unverified lead — review before relying on it.
- **[pingcap/tidb](https://github.com/pingcap/tidb)** — TiDB is built for agentic workloads that grow unpredictably, with ACID guarantees and native support for transactions, analytics, and vector search. No data silos. No noisy neighbors. No infrastructur <!-- repo:pingcap/tidb -->
  - Meta: Go, license Apache-2.0, ★40,802; seen 2026-12-03; topics: agent, agent-context, agent-memory, agentic, ai, cloud-native
  - Status: unverified lead — review before relying on it.
- **[drawdb-io/drawdb](https://github.com/drawdb-io/drawdb)** — Free, simple, and intuitive online database diagram editor and SQL generator. <!-- repo:drawdb-io/drawdb -->
  - Meta: JavaScript, license AGPL-3.0, ★40,474; seen 2026-12-03; topics: database, database-design, database-diagram, database-schema, dbml, diagram-editor
  - Status: unverified lead — review before relying on it.
- **[redis/redis](https://github.com/redis/redis)** — For developers, who are building real-time data-driven applications, Redis is the preferred, fastest, and most feature-rich cache, data structure server, and document and vector query engine. <!-- repo:redis/redis -->
  - Meta: C, license NOASSERTION, ★77,934; seen 2026-12-03; topics: cache, caching, database, distributed-systems, in-memory, in-memory-database
  - Status: unverified lead — review before relying on it.
- **[ClickHouse/ClickHouse](https://github.com/ClickHouse/ClickHouse)** — ClickHouse® is a real-time analytics database management system <!-- repo:ClickHouse/ClickHouse -->
  - Meta: C++, license Apache-2.0, ★51,328; seen 2026-12-03; topics: ai, analytics, big-data, clickhouse, cloud-native, cpp
  - Status: unverified lead — review before relying on it.
- **[duckdb/duckdb](https://github.com/duckdb/duckdb)** — DuckDB is a high-performance analytical database system <!-- repo:duckdb/duckdb -->
  - Meta: C++, license MIT, ★43,677; seen 2026-12-03; topics: analytics, database, embedded-database, olap, sql
  - Status: unverified lead — review before relying on it.
- **[sqlmapproject/sqlmap](https://github.com/sqlmapproject/sqlmap)** — Automatic SQL injection and database takeover tool <!-- repo:sqlmapproject/sqlmap -->
  - Meta: Python, license NOASSERTION, ★39,128; seen 2026-12-03; topics: api-security, appsec, database, database-security, dbms, detection
  - Status: unverified lead — review before relying on it.
- **[etcd-io/etcd](https://github.com/etcd-io/etcd)** — Distributed reliable key-value store for the most critical data of a distributed system <!-- repo:etcd-io/etcd -->
  - Meta: Go, license Apache-2.0, ★52,695; seen 2026-12-03; topics: cncf, consensus, database, distributed-database, distributed-systems, etcd
  - Status: unverified lead — review before relying on it.
