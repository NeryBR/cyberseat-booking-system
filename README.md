# CyberSeat

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=20232A)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Framer Motion 12](https://img.shields.io/badge/Framer_Motion-12-6A3DE8)
![Three.js](https://img.shields.io/badge/Three.js-3D-000000?logo=threedotjs&logoColor=white)

![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=20232A)
![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white)
![Node.js 24](https://img.shields.io/badge/Node.js-24-417E38?logo=nodedotjs&logoColor=white)
![Playwright Core](https://img.shields.io/badge/Playwright_Core-tests-2E7D32)

## Information System for Managing Gaming Station Reservations in Esports Centres

CyberSeat is a diploma project developed within the **Software Engineering** programme at Astana IT University.

| Item | Details |
|---|---|
| Group | SE-2404 |
| Supervisor | Myrzakerimova Alua |
| Team members | Aibekuly Alibi, Akhmetov Nurali, Mansur Urynbassar |
| Current stage | ECR-21 · Working web and mobile prototypes. The server design is documented. Implementation and integration are pending. |

## Project Overview

CyberSeat helps players plan a visit to a gaming club in Kazakhstan. A group of five, for example, needs five adjacent PCs with suitable equipment available for the same three hours. The project aims to combine that search with reservations, club administration and a way to find teammates at the same venue.

The [Next.js website](apps/web/) and [Expo app](apps/mobile/) share search rules. Both let players choose a city, start time, duration and group size. The website includes a test club in Almaty with a 3D seating plan, booking history, teammate listings and a four-team CS2 bracket. These features store data in the current browser. Club owners can preview a listing. See [Configuration and Local Execution](#configuration-and-local-execution) to run either client.

## Problem Statement and Aim

When reservations are handled through phone calls, messaging applications, and separate spreadsheets, the displayed availability may differ from the actual schedule. Concurrent requests increase the risk of overlapping reservations, while fragmented records make utilisation analysis difficult.

The project aims to design, implement, and evaluate an information system that combines the search for available gaming stations, interval-based reservations, and club management with role-based access control.

The expected practical benefit is a reduction in manual reservation operations and improved schedule consistency. User needs and the suitability of the proposed interaction design will be evaluated through interviews and prototype assessment.

## Scope and Planned Functionality

| User role | Planned capabilities |
|---|---|
| Guest | Browse the club catalogue, gaming-station specifications, and availability |
| Registered visitor | Create and cancel personal reservations, view reservation history, and browse the event calendar |
| Club administrator | Maintain club profiles, equipment, prices, stations, schedules, reservations, unavailable intervals, events, and reports for assigned clubs |
| System administrator | Review new clubs and profile changes before publication, and manage administrator assignments |

### Primary User Flow

**Choose a city and time → enter group size → compare clubs → select stations on the floor plan → confirm → view the booking in the player account.**

The website demonstrates this flow at Orbit Arena in Almaty. The test hall has two rows of five PCs. A three-hour session for five players costs 18,000 ₸ at the demo rate of 1,200 ₸ per PC per hour. Confirmation, history and cancellation use local browser storage.

Before confirmation, the server must recheck station availability. If a conflict is detected, the user is asked to select another station or time.

Detailed visitor and administrator scenarios are documented in [User and Administrator Scenarios](docs/requirements/user-scenarios.md).

### User Interface

| Area | Available in the prototype | Planned functionality |
|---|---|---|
| Club search | 20 cities, date and time controls, 1–6 hours and 1–5 players. Web search stores filters in the results URL. | Compare equipment, prices and live availability on a floor plan |
| Player account | Sign-in and registration layouts, local booking history and cancellation | Authentication, active bookings, cancellation and history |
| Club management | Local web preview with address, amenities, zones, PC counts, equipment and hourly rates | Save changes, submit listings for review and manage schedules |
| Moderation | Empty review queue on the website | Approve or return submissions and record decisions |
| Community | Web lobby, local recruitment posts and four-team CS2 bracket | Voluntary club-specific recruitment posts, team registration and tournament results |

The website includes Russian and Kazakh drafts of the offer, terms, privacy and cookie policies.

## Proposed Architecture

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


For a group booking, all selected stations must be reserved in one transaction. The [extension proposal](apps/api/extensions.md) describes the planned group, club review and tournament workflows.

### Principal Data Entities

The initial domain model includes a user, club, administrator assignment, gaming station, working schedule, unavailable interval, reservation, event, and audit-log entry.

### Key Requirements

- Active reservations for the same station must not overlap, including when requests are submitted concurrently.
- Every reservation must comply with the club's working schedule and unavailable intervals.
- A cancelled reservation must remain in history while releasing the occupied interval.
- A visitor may access only their own reservations.
- A club administrator may access only clubs assigned to them.
- Reservation creation and maintenance blocking must use consistent conflict rules.
- Dates and times must be displayed in the selected club's time zone.

Protection against conflicting reservations is planned at the transaction and database-constraint levels. A preliminary availability check in the user interface is not the sole protection mechanism.

## Technology Stack

| Component | Technologies | Status |
|---|---|---|
| Web interface | Next.js 16, React 19, TypeScript, Tailwind CSS 4, custom CSS, Framer Motion, Three.js | Running prototype |
| Mobile application | React Native, Expo SDK 58, TypeScript | Android bundle exported |
| Shared search logic | TypeScript, Node.js test runner | Used by both clients |
| Server application | Python, FastAPI, Pydantic | Proposed |
| Database and migrations | PostgreSQL, SQLAlchemy, Alembic | Proposed |
| Browser testing | Playwright Core, Google Chrome | Automated client checks |
| Server and load testing | Pytest, k6 | Planned |
| Integrated environment | Docker Compose | Planned |
| Version control and task management | GitHub, YouTrack | In use |

The [repository guide](docs/project/repository-guide.md) maps the current application directories to the original design and explains how the clients share validation rules.

## Team Responsibilities

The following table defines the planned individual responsibilities and deliverables.

| Team member | Area of responsibility | Planned deliverables |
|---|---|---|
| Aibekuly Alibi | Database and reservation module | ER diagram, migrations, reservation creation and cancellation API, overlap prevention, integration tests, and load tests |
| Akhmetov Nurali | Administrative server functionality | Roles and permissions, club and schedule management, reporting, and verification of administrative operations |
| Mansur Urynbassar | Visitor and administrator interfaces | UX mockups, application screens, API integration, event-calendar interface, and verification of user scenarios |

Tasks are managed in the shared YouTrack project using the **ECR** prefix. Task identifiers are included in branch names, commit messages, and Pull Request descriptions to connect planned work with repository changes.

## Verification and Evaluation Overview

The [shared search tests](packages/search/search.test.mjs) cover time boundaries, input limits and Russian labels. The [web tests](apps/web/tests/) cover seat selection, keyboard and touch interaction, navigation, booking conflicts across browser tabs and tournament results. The planned system evaluation covers the following areas.

| Area | Planned method | Evaluation criterion |
|---|---|---|
| Reservation workflow | Integration tests for creation and cancellation | Correct changes to reservation status and station availability |
| Concurrent requests | Simultaneous requests for overlapping intervals at the same station | No more than one confirmed reservation |
| Access control | Requests for owned and unowned resources from different roles | No unauthorised access |
| Reporting | Comparison with a controlled data set | Calculated indicators match expected values |
| Performance | API load testing | Response time, throughput, and error rate measured under a defined workload |
| Interface usability | Users complete representative tasks | Task-success rate, completion time, and number of user errors |

Detailed metrics, test conditions, and baseline comparisons are maintained in the [verification and evaluation plan](docs/testing/verification-and-evaluation-plan.md).

## Development Stages

| Stage | Expected outcome |
|---|---|
| Initial evaluation by October 24, 2026 | Project justification, literature and existing-system reviews, requirements, architectural diagrams, UX prototype, and evaluation plan |
| Frontend prototype (ECR-21) | Next.js web screens, Expo search interface and shared validation. |
| Application foundation | Data model, migrations, authentication, and the club and station catalogue |
| Minimum viable product | Complete reservation workflow, personal account, initial administration panel, and overlap prevention |
| Diploma-version development | Floor layout, event calendar, reporting, and audit log |
| Final evaluation | Test results, refined interface, complete documentation, and a demonstrable system |

Group invitations, teammate matching and tournament management extend the core reservation workflow. Online payments, a loyalty programme, and hardware management are outside the mandatory project scope.

## Start Here

Start with [the client guide](apps/web/README.md) for the runnable version. The documents below cover the diploma requirements, implementation plans and evaluation criteria.

| Your goal | Read first |
|---|---|
| Understand the project and find deliverables | [Documentation map](docs/README.md) and [PDF design dossier](docs/report/CyberSeat_Alibi_October24.pdf) |
| Develop booking or the shared database | [Backend guide](apps/api/README.md), [booking requirements](docs/requirements/booking-and-nfr.md) and [transaction architecture](docs/diagrams/architecture.md) |
| Develop administration, access, events or reports | [Server module map](apps/api/app/modules/README.md) |
| Develop the visitor/admin interface | [Web screens](apps/web/app/), [mobile entry point](apps/mobile/App.tsx) and [shared filters](packages/search/search.ts) |
| Plan or implement verification | [System checks](tests/README.md), [backend checks](apps/api/tests/README.md) and [evaluation evidence](docs/testing/README.md) |
| Make a team change | [Contribution guide](CONTRIBUTING.md) and [repository/configuration contract](docs/project/repository-guide.md) |

## Configuration and Local Execution

Use **Node.js 24** and npm from the repository root. Each client has a separate lockfile. No database, API keys or environment files are required.

### Website

```sh
npm ci --prefix apps/web
npm run build
npm start
```

Open [CyberSeat on port 3092](http://127.0.0.1:3092/), [the test hall](http://127.0.0.1:3092/club/orbit) or [the club editor](http://127.0.0.1:3092/preview/owner). For live edits, run `npm run dev` and follow the address printed by Next.js.

### Mobile Application

```sh
npm ci --prefix apps/mobile
npm run mobile
```

Open the app using the Expo terminal. The [mobile guide](apps/mobile/README.md) includes the Android export command. To install both clients in a fresh checkout, run `npm run setup` instead of the two separate install commands.


### Verification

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


The root [environment example](.env.example) documents the optional website origin and planned server settings.

## Project Resources

- [Main GitHub repository](./)
- [YouTrack Agile board](https://nerybr.youtrack.cloud/agiles/204-1/current)
- [User and Administrator Scenarios](docs/requirements/user-scenarios.md)
- [Alibi's October 24 deliverables](docs/report/alibi-deliverables.md): proposal, critical literature review, technology comparison, booking requirements and architectural diagrams. Team agreement confirmed by Alibi on October 23, 2026.
- [Design dossier (PDF)](docs/report/CyberSeat_Alibi_October24.pdf): readable portrait edition with clickable contents, section navigation, requirement cards and full-page architectural views.
- [ECR-14 repository verification](docs/project/repository-verification.md): authorship, structure, configuration and checks for the initial submission.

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

## Current Limitations

The web catalogue contains one test club. Bookings, recruitment posts and tournament results stay in the current browser profile and origin. The Expo app validates search inputs and displays empty states. The Android export verifies packaging only.

Authentication, shared availability, server-side conflict prevention and moderation remain pending. Club previews are temporary. No booking or payment reaches a real club. The [earlier UX simulation](docs/ux/) remains available separately.
