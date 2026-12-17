# Domain boundaries

Each module owns its rules and records inside one FastAPI application. Cross-module commands share a transaction. The [HTTP adapter](../api/README.md) translates requests and results. The [transaction coordinator](../db/README.md) handles locking, rollback and retry policy.

| Module | Owner | Exclusive responsibility | Callers and dependencies |
| --- | --- | --- | --- |
| [Identity](identity/README.md) | Nurali | User identity, sessions and club assignments | Supplies actor and resource checks for every protected read and write |
| [Catalogue](catalogue/README.md) | Nurali | Club identity, time zone, station metadata and activity history | Supplies club and station facts to booking, administration and reporting |
| [Booking](booking/README.md) | Alibi | Availability, confirmed occupancy, cancellation and durable replay | Reads catalogue and effective schedule data. Owns the cancellation command for both visitors and administrators. |
| [Administration](administration/README.md) | Nurali | Working hours, dated exceptions, maintenance and club operation commands | Reads protected bookings under guard before changing capacity. Delegates station changes to catalogue and cancellation to booking. |
| [Events](events/README.md) | Nurali | Event publication and cancellation history | Uses club assignments and zone. Does not claim stations. |
| [Reporting](reporting/README.md) | Nurali | Metric definitions, scoped reports and audit retrieval | Reads committed snapshots. The originating operation records its audit entry. |

## Avoid service cycles

Booking needs the effective schedule to check availability. Administration needs reservation facts to check a proposed closure. Define small read interfaces for these facts, implemented against the current database transaction. The two services must never call one another recursively or open separate transactions for these checks.

A system operation to revoke an assignment belongs to identity. A club closure belongs to administration. Both must coordinate on the relevant club guard so a waiting command cannot reuse a revoked permission. A future listing review is a [separate proposal](../../extensions.md) with no inherited operational rights.

Add domain services, persistence code and tests only when the corresponding workflow is implemented.
