# Transaction coordinator

Alibi and Nurali share this boundary. One PostgreSQL transaction protects each business change. The [ECR-10 protocol](../../../../docs/diagrams/architecture.md) specifies `READ COMMITTED` with explicit guards.

1. Resolve the actor. For reservation creation claim the unique owner and operation key. Compare the canonical payload with the original before replay. Preserve the mapping even after cancellation.
2. Lock the club guard first. Use `FOR SHARE` for station operations and `FOR UPDATE` for club-wide changes. Coordinate assignment changes on the same club guard.
3. Acquire station guards with `FOR UPDATE` for creation, cancellation, maintenance and station state changes. For a batch lock all clubs in ascending ID order, then all stations in ascending ID order.
4. After waiting, recheck the actor's scope, server time, club and station state, working hours, confirmed reservations and maintenance. A capacity change must protect every confirmed booking whose end is still in the future. A new minimum duration applies prospectively.
5. Commit the domain changes, durable operation mapping where applicable, and success audit together. Reject conflicting changes in full. Record rejected operations separately without retaining a partial business write.
6. Return success only after commit. Map known interval conflicts to 409. Retry only a full transaction after a retryable deadlock or serialization failure, within [NFR-05](../../../../docs/requirements/booking-and-nfr.md) bounds. Timeouts and exhausted retries require explicit failure.

Use finite half-open intervals `[start, end)`. The proposed PostgreSQL exclusion constraint rejects overlapping confirmed reservations on the same station. Maintenance occupies a separate table, so both writers still need shared guards. Exercise the [integration cases](../../tests/integration/README.md) with independent connections before claiming concurrency safety.
