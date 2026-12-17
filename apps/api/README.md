# CyberSeat API design

**Status — awaiting design review.** The [web](../web/README.md) and [mobile](../mobile/README.md) clients run independently. The web prototype keeps bookings in the browser. This directory contains the proposed server contracts and verification plan. It has no executable API, migrations or database yet.

## Deployment and code boundaries

The target is one Python application serving REST requests from both clients. Six domain modules share a PostgreSQL database. A booking and a conflicting maintenance block must pass through the same transaction coordinator, even if different FastAPI workers receive the requests.

| Location | What belongs here |
| --- | --- |
| [HTTP boundary](app/api/README.md) | Route registration, request validation, response models and safe errors |
| [Shared contracts](app/core/README.md) | Configuration, authenticated context and correlation IDs |
| [Domain modules](app/modules/README.md) | Identity, catalogue, booking, administration, events and reporting |
| [Persistence](app/db/README.md) | Transaction scope, guard locks, rollback and bounded retries |
| [Schema history](migrations/README.md) | Planned Alembic revisions and repeatable database setup |
| [Verification](tests/README.md) | Planned unit tests and PostgreSQL integration tests |

A route delegates each command to one application service. That service obtains a transaction from the coordinator and calls the owning modules with that transaction. Only the outer service commits. Shared infrastructure has no dependency on routes or business modules. Each module exposes queries and commands to other modules and retains ownership of its writes.

## Authority and visibility

| Actor | Scope |
| --- | --- |
| Guest | Public catalogue, station availability and the public calendar |
| Registered visitor | Personal reservations identified by authenticated user ID |
| Club administrator | Operational changes, limited booking details, reports and audit for explicitly assigned clubs |
| Superadministrator | Club creation, activation, time zones, assignments and audit of those system actions. Club operations still require an assignment. |

The [role matrix](../../docs/requirements/roles-and-permissions.md) defines the full policy. The server resolves the actual club of each resource, including nested station IDs, before granting access. The owner and moderation screens are previews. The proposed [publication review process](extensions.md) grants no permissions under the current role matrix.

## Example of a booking race

Two visitors see PC 04 as available from 19:00 to 20:00. One confirms while the other is still choosing. The second request must recheck the interval after acquiring the guards. It returns a conflict and refreshes available choices. A second request from the *first* visitor using the same operation key and same input retrieves the committed reservation. This distinction also covers a lost confirmation response.

See the [booking requirements](../../docs/requirements/booking-and-nfr.md), [administrative safeguards](../../docs/requirements/administrative-requirements.md) and [transaction protocol](../../docs/diagrams/architecture.md).

## Implementation order

| Stage | Work | Evidence required before proceeding |
| --- | --- | --- |
| ECR-12 | Review schema, foreign keys, time ranges, effective schedules, operation identity and audit history | Walk through adjacent bookings, concurrent booking and maintenance, revocation and cancellation against the proposed model |
| ECR-22 | Add the FastAPI entry point, configuration, authenticated identity, migrations, catalogue reads and single-station reservations | Rebuild a disposable database and demonstrate identity checks, concurrency, rollback and reconciliation after restart |
| ECR-23 | Add club operations, platform controls, informational events and reporting | Exercise two-club isolation, races with configuration changes and hand-calculated utilisation fixtures |
| Separate review | Evaluate [group reservations, club submissions, teammate discovery and tournaments](extensions.md) | Approve new roles, data visibility and failure handling before exposing these features across devices |

When a workflow moves to the server, both clients must use its committed records. Never upload browser demo data as real reservations or fall back to a simulated success on API failure.

Alibi coordinates booking and persistence. Nurali coordinates administration. Both review the shared schema and transaction rules. [ECR-6](../../docs/research/technology-comparison.md) records the proposed tooling.
