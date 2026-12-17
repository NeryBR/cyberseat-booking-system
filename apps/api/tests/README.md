# Backend verification

| Path | Scope | Owners |
|---|---|---|
| [`unit/`](unit/README.md) | Pure business rules and validation helpers | Module owners |
| [`integration/`](integration/README.md) | Actual PostgreSQL constraints, transactions, permissions and API effects | Alibi and Nurali |

Pytest is the proposed runner. Add fixtures and runner configuration alongside the first server implementation. The current client runs its browser tests in [apps/web](../../web/README.md). Reserve [`tests/e2e/`](../../../tests/e2e/README.md) for cross-component tests and [`tests/load/`](../../../tests/load/README.md) for load workloads.

Use a separate disposable test database and synthetic data. Never run destructive setup against development, supervisor or customer databases. Executed evidence should record the commit, environment and result in `docs/testing/`.
