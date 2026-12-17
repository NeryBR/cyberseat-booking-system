# Repository and configuration guide

[Project overview](../../README.md) · [Contributing](../../CONTRIBUTING.md) · [Verification](../../tests/README.md)

## Layout decision

Keep the Next.js and Expo applications in one repository. They release independently and have different React and platform dependencies. Each keeps its own npm lockfile. The [root scripts](../../package.json) delegate to the client folders and install no runtime libraries at the root.

Both clients import one [TypeScript search module](../../packages/search/search.ts). The web alias and Metro watch folder resolve that source directly. A build needs the relevant app and the shared directory. A copy of the web folder alone is incomplete.

| Earlier location | Current location | Purpose |
|---|---|---|
| `frontend/trial/web` | [apps/web](../../apps/web/) | Next.js application and Chrome tests |
| `frontend/trial/mobile` | [apps/mobile](../../apps/mobile/) | Expo application |
| `frontend/trial/shared` | [packages/search](../../packages/search/) | City list, date and time defaults, validation and labels |
| `backend` | [apps/api](../../apps/api/) | API design, migration plan and test strategy |
| `frontend/src` and `frontend/tests` | [Initial web plan](initial-web-plan/) | Archived planning documents from the original scaffold |

The [October verification record](repository-verification.md) describes the original submission. Its dates, review evidence and counts are historical.

## Dependency direction

- Route files compose features. Features own user actions and local state. A feature may consume another feature’s small public functions, such as the catalogue’s use of seat availability. Importing a screen to reuse a calculation couples their lifecycles.
- The [3D scenes](../../apps/web/src/scenes/) receive selections and emit interactions. The same booking state drives the numbered buttons, so losing a WebGL context must not change ownership or pricing.
- Platform code stays in the app that uses it. Shared search code is independent of React, WebGL, Expo, browser storage and the network. The [repository tests](../../tests/repository.test.mjs) check local Markdown links and scan TypeScript imports for violations.
- The clients have no database access. When the [server](../../apps/api/README.md) is introduced, it will validate input, resolve the authenticated actor and enforce the club scope on each operation.

## Target write path

A player and a staff member may act on the same station. Reservation creation, cancellation, schedule changes and maintenance need one lock order and one transaction policy. Separate HTTP routes can still call the same coordinator.

```mermaid
sequenceDiagram
    participant C as Web or Expo
    participant A as FastAPI
    participant B as Booking service
    participant D as PostgreSQL
    C->>A: Station, interval, operation key
    A->>B: Authenticated actor and validated input
    B->>D: Begin transaction and claim owner plus key
    alt Existing key with identical input
        D-->>B: Original reservation
        B-->>A: Replay original result
    else Existing key with changed input
        B-->>A: Reject key reuse
    else New request
        B->>D: Lock club and station, then recheck scope and schedule
        alt Available and authorised
            B->>D: Commit reservation, operation result and audit
            B-->>A: Confirmed reservation
        else Conflict or lost access
            B->>D: Roll back
            B-->>A: Conflict or access failure
        end
    end
    A-->>C: Result of this operation
```

If a response is lost, the client retains the operation key and reconciles the request before attempting another booking. The [database coordinator](../../apps/api/app/db/README.md) defines guard order. The [module map](../../apps/api/app/modules/README.md) assigns business rules. The [extension proposal](../../apps/api/extensions.md) covers group bookings, moderation, teammate posts and competitions.

## Configuration

The clients run without any environment file. The root [example](../../.env.example) records intended keys. It does not create accounts or automatically load settings into an app.

| Setting | Consumer | Use |
|---|---|---|
| `SITE_URL` | Next.js | Optional canonical origin, for example `http://127.0.0.1:3092`. Set before the build in the process environment or `apps/web/.env.local`. |
| `TEST_PORT` | Browser checks | Local port of the already running app. Defaults to 3092. |
| `CYBERSEAT_ENV`, `API_HOST`, `API_PORT`, `CORS_ORIGINS`, `APP_SECRET_KEY` | Planned API | Server configuration and explicit allowed client origins |
| `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USER`, `DATABASE_PASSWORD` | Planned API | PostgreSQL connection settings |
| `TEST_DATABASE_NAME` | Planned integration runner | Separate disposable database. Verify isolation before setup. |

Keep credentials out of Git and client bundles. Store only synthetic fixtures in the repository. Generated builds, Expo exports, browser profiles and local database files belong outside the committed source tree.

## Implementation sequence

Review the ECR-12 schema before adding migrations. Establish authenticated single-station creation and cancellation under ECR-22, then add ECR-23 administrative operations against the same transaction protocol. Each workflow should switch to server authority explicitly. An unavailable API must never silently create a browser-only confirmation.

Check the [requirements](../requirements/booking-and-nfr.md) and [evaluation plan](../testing/verification-and-evaluation-plan.md) when changing these boundaries. The [original architecture views](../diagrams/architecture.md) retain their agreed scope.
