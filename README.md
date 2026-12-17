# CyberSeat

## Information System for Managing Gaming Station Reservations in Esports Centres

CyberSeat is a Software Engineering diploma project at **Astana IT University**. It helps players find PCs for a shared session and gives clubs a way to manage the same schedule.

| Project | Details |
|---|---|
| Group | SE-2404 |
| Supervisor | Myrzakerimova Alua |
| Team | Aibekuly Alibi, Akhmetov Nurali, Mansur Urynbassar |
| Stage | ECR-21 · Web and mobile prototypes. The API and database are in design. |

[Run locally](#quick-start) · [Architecture](#architecture) · [Repository structure](#repository-structure) · [Verification](#verification) · [Diploma materials](#project-resources)

![CyberSeat web prototype with club search, teammates and tournaments](docs/ux/cyberseat-home.jpg)

## Project Overview

Five friends want adjacent PCs for the same three hours. The club may have five free stations spread across two rows. CyberSeat checks whether the group fits together and shows the selected seats and total cost before confirmation.

The main engineering problem is what happens between search and confirmation. A player can see an available PC moments before another player books it or a club employee blocks it for maintenance. The planned reservation service will recheck availability inside the same transaction that records the booking.

### Try the web demo

1. Choose **Алматы** (Almaty), a future time, three hours and five players. There are 20 city options and one test club, **Orbit Arena**.
2. Open the club and select five adjacent PCs in the 3D hall or use the numbered controls. The hall has two rows of five. The demo rate is 1,200 ₸ per PC per hour, so this visit costs 18,000 ₸.
3. Confirm, open **Мои брони** (My bookings), inspect the seat map and cancel. Search again for the same interval to see the seats released.
4. Open **Тиммейты** (Teammates) to assemble a roster or **Турниры** (Tournaments) to enter the four-team CS2 bracket. Registering a team does not reserve PCs.

[View the 3D seating plan](docs/ux/cyberseat-hall.jpg)

**Demo data stays in the current browser profile and origin.** A friend opening the same URL on a second device has a separate history. No booking, payment or player information reaches a real club.

## Quick Start

Use **Node.js 24** and npm from the repository root. Each client has a separate lockfile. No database, API keys or environment files are required.

### Website

```sh
npm ci --prefix apps/web
npm run build
npm start
```

Open [CyberSeat on port 3092](http://127.0.0.1:3092/), [the test hall](http://127.0.0.1:3092/club/orbit) or [the club editor](http://127.0.0.1:3092/preview/owner). For live edits, run `npm run dev` and follow the address printed by Next.js.

### Mobile application

```sh
npm ci --prefix apps/mobile
npm run mobile
```

Open the app using the Expo terminal. The [mobile guide](apps/mobile/README.md) includes the Android export command. To install both clients in a fresh checkout, run `npm run setup` instead of the two separate install commands.

## What Works Today

| Area | Implemented | Remaining work |
|---|---|---|
| Search | Both clients validate the city, date, time, session length and party size in UTC+5. Web search preserves filters in the URL. | Live inventory and mobile results |
| Reservations | The website supports selection, local conflict checks, confirmation, history and cancellation. | Authenticated ownership, server time, concurrent requests and durable storage |
| Teams and competitions | Local teammate posts, a five-player lobby, tournament applications and a bracket on the web | Shared membership, invitations and authorised result updates |
| Club operations | A club can preview a listing with zones and equipment. Sign-in and moderation screens are previews. | Accounts, submissions, review decisions, schedules and operational reports |

The mobile app currently displays empty states for results, teammates and tournaments. The website includes Russian and Kazakh drafts of the offer, terms, privacy and cookie policies.

## Architecture

CyberSeat uses **one repository with two independent clients**. They import the same TypeScript search rules. The website separates route composition, user workflows, 3D rendering and browser storage. There is no shared server state yet.

The target is a **three-tier client–server system**. Both clients will call one FastAPI application organised as a modular monolith. PostgreSQL will store the authoritative records. Dashed arrows show planned connections.

```mermaid
flowchart LR
    Rules["Shared search rules"] --> Web["Next.js web"]
    Rules --> Mobile["React Native / Expo"]
    Web --> Local["Browser storage · demo"]
    Web -.-> REST
    Mobile -.-> REST
    subgraph Service["Planned FastAPI application"]
        REST["REST boundary"] --> Identity["Identity and access"]
        REST --> Catalogue["Catalogue"]
        REST --> Booking["Booking"]
        REST --> Admin["Administration"]
        REST --> Events["Events"]
        REST --> Reporting["Reporting"]
        Booking --> Tx["Reservation and schedule transactions"]
        Admin --> Tx
        Catalogue --> Tx
    end
    Tx -.-> DB[("PostgreSQL")]
    Identity -.-> DB
    Events -.-> DB
    Reporting -.-> DB
```

### One schedule for every writer

- **Time.** Intervals use `[start, end)`. A session ending at 15:00 allows the next one to begin at 15:00. Store instants and display them in the club’s time zone.
- **Conflicts.** Booking, cancellation, station changes and maintenance share the [transaction protocol](apps/api/app/db/README.md). After acquiring locks, the service checks permissions and availability again. A database constraint protects each station against overlapping confirmed reservations.
- **Retries.** If a confirmation response is lost, retrying with the same owner, operation key and input must return the original reservation. Cancellation releases the interval and keeps the history.
- **Access.** Visitors see their own bookings. Club administrators work within assigned clubs. Creating clubs or granting assignments does not automatically give a superadministrator operational access to those clubs.

The [agreed requirements](docs/requirements/booking-and-nfr.md) start with one station per reservation. The [extension proposal](apps/api/extensions.md) explains how a single command could reserve all five PCs or none, keep listing changes private until approval and separate recruitment from booking history.

## Repository Structure

```text
cyberseat-booking-system/
├── apps/
│   ├── web/
│   │   ├── app/                 Next.js routes, metadata and layout
│   │   ├── src/
│   │   │   ├── features/        Search results, bookings, teams and other workflows
│   │   │   ├── scenes/          Three.js hall and trophy
│   │   │   └── shared/          Shell, search controls and styles
│   │   ├── public/              Fonts and artwork
│   │   └── tests/               Seat logic and browser checks
│   ├── mobile/                  Expo client and Metro configuration
│   └── api/                     Server design and implementation plan
│       ├── app/                 HTTP, core, persistence and six domain modules
│       ├── migrations/          Planned Alembic history
│       └── tests/               Server verification plan
├── packages/search/             Shared TypeScript rules and tests
├── tests/                       Repository checks and system test plans
├── docs/                        Requirements, architecture, research, UX and reports
├── package.json                 Root commands
└── .env.example                 Configuration reference
```

See the [repository guide](docs/project/repository-guide.md) for the migration map, configuration and dependency rules.

## Technology Stack

| Component | Technology | Status |
|---|---|---|
| [Web](apps/web/) | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, Three.js | Runnable |
| [Mobile](apps/mobile/) | React Native, Expo SDK 58, TypeScript | Runnable prototype |
| [Shared search](packages/search/) | TypeScript, Node.js test runner | Used by both clients |
| [Web checks](apps/web/tests/) | Playwright Core with Google Chrome | Runnable |
| [API](apps/api/) | Python, FastAPI, Pydantic | Proposed |
| Persistence | PostgreSQL, SQLAlchemy, Alembic | Proposed |
| Server verification | Pytest and k6 | Planned |

## Verification

From the repository root after `npm run setup`, with the website stopped, run the following command.

```sh
npm run verify
```

This checks local documentation links, import boundaries, search rules and seat availability, builds Next.js and checks both clients with TypeScript. Run `npm test` for just the repository and logic checks.

For browser testing, start the built website with `npm start`, then run the following command in a second terminal with Google Chrome installed.

```sh
npm run test:browser
```

The [test map](tests/README.md) distinguishes client checks from the planned database and load tests. A two-tab check exercises browser storage. The [evaluation plan](docs/testing/verification-and-evaluation-plan.md) calls for independent database connections, access-control checks, performance measurements and usability tasks. Exporting an Android bundle checks packaging only.

## Team Responsibilities

| Team member | Responsibility |
|---|---|
| Aibekuly Alibi | Data model, migrations, reservation lifecycle, overlap prevention, integration and load testing |
| Akhmetov Nurali | Identity, club administration, schedules, permissions, reporting and audit |
| Mansur Urynbassar | Visitor and administrator interfaces, UX, API integration and interaction tests |

## Development Stages

1. **ECR-21 · Clients.** Maintain the working web and mobile prototypes and shared search behaviour.
2. **ECR-12 · Data model.** Review resource ownership, station intervals, operation keys and migration strategy.
3. **ECR-22 · Reservations.** Implement identity, catalogue reads, confirmation, cancellation and recovery after a lost response.
4. **ECR-23 · Operations.** Add assigned-club administration, maintenance, events, reporting and audit.
5. **Evaluation.** Verify concurrency, authorisation and usability before expanding group and community features.

Online payments, loyalty programmes and hardware management remain outside the mandatory diploma scope.

## Project Resources

- [Documentation map](docs/README.md) · [User scenarios](docs/requirements/user-scenarios.md) · [Roles and permissions](docs/requirements/roles-and-permissions.md)
- [Architecture and diagrams](docs/diagrams/architecture.md) · [Server module map](apps/api/app/modules/README.md) · [Verification plan](docs/testing/README.md)
- [October design dossier (PDF)](docs/report/CyberSeat_Alibi_October24.pdf) · [Deliverables](docs/report/alibi-deliverables.md) · [Original repository verification](docs/project/repository-verification.md)
- [YouTrack board](https://nerybr.youtrack.cloud/agiles/204-1/current) · [Contribution guide](CONTRIBUTING.md)
