# CyberSeat

## Information System for Managing Gaming Station Reservations in Esports Centres

CyberSeat is a diploma project developed within the **Software Engineering** programme at Astana IT University.

| Item | Details |
|---|---|
| Group | SE-2404 |
| Supervisor | Myrzakerimova Alua |
| Team members | Aibekuly Alibi, Akhmetov Nurali, Mansur Urynbassar |
| Current stage | ECR-21 · Working web and mobile prototypes. Backend design and integration are pending. |

## Project Overview

CyberSeat helps players plan a visit to a gaming club in Kazakhstan. A group of five, for example, needs five adjacent PCs with suitable equipment available for the same three hours. The project aims to combine that search with reservations, club administration and a way to find teammates at the same venue.

The [Next.js website](frontend/trial/web/) and [Expo app](frontend/trial/mobile/) share search rules. Both let players choose a city, start time, duration and group size. The website includes a test club in Almaty with a 3D seating plan, booking history, teammate listings and a four-team CS2 bracket. These features store data in the current browser. Club owners can preview a listing. See [Configuration and Local Execution](#configuration-and-local-execution) to run either client.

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

The prototype covers the search form and results screen. The remaining steps depend on a live catalogue and reservation service.

Before confirmation, the server must recheck station availability. If a conflict is detected, the user is asked to select another station or time.

Detailed visitor and administrator scenarios are documented in [User and Administrator Scenarios](docs/requirements/user-scenarios.md).

### User Interface

| Area | Available in the prototype | Planned functionality |
|---|---|---|
| Club search | 20 cities, date and time controls, 1–6 hours and 1–5 players. Web search stores filters in the results URL. | Compare equipment, prices and live availability on a floor plan |
| Player account | Web sign-in and registration layouts | Authentication, active bookings, cancellation and history |
| Club management | Local web preview with address, amenities, zones, PC counts, equipment and hourly rates | Save changes, submit listings for review and manage schedules |
| Moderation | Empty review queue on the website | Approve or return submissions and record decisions |
| Community | Teammate and tournament sections on both clients | Voluntary club-specific recruitment posts, team registration and tournament results |

The website includes Russian and Kazakh drafts of the offer, terms, privacy and cookie policies. The [desktop preview](docs/ux/cyberseat-web-preview.jpg) shows the current search interface.

## Proposed Architecture

The clients share TypeScript validation and display rules. The proposed FastAPI service would enforce permissions and coordinate reservation transactions in PostgreSQL. Dashed links show the planned integration.

```mermaid
flowchart LR
    Players["Players"] --> Web["Next.js website"]
    Players --> Mobile["React Native / Expo"]
    Staff["Club and platform staff"] --> Web
    Shared["Shared TypeScript search rules"] --> Web
    Shared --> Mobile
    Web -.-> API["Proposed FastAPI service"]
    Mobile -.-> API

    subgraph Server["Proposed server modules"]
        Access["Users and access control"]
        Clubs["Clubs and gaming stations"]
        Booking["Schedules and reservations"]
        Events["Events"]
        Reports["Reports and audit log"]
    end

    API --> Access
    API --> Clubs
    API --> Booking
    API --> Events
    API --> Reports
    Access --> DB[("PostgreSQL")]
    Clubs --> DB
    Booking --> DB
    Events --> DB
    Reports --> DB
```

Both clients should use the same reservation operation. The server must check the requested interval against working hours, maintenance and existing bookings within a transaction. For group bookings, all selected stations must be reserved together or released together.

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
| Web interface | Next.js 16, React 19, TypeScript, Tailwind CSS 4, custom CSS, Framer Motion | Running prototype |
| Mobile application | React Native, Expo SDK 58, TypeScript | Android bundle exported |
| Shared search logic | TypeScript, Node.js test runner | Used by both clients |
| Server application | Python, FastAPI, Pydantic | Proposed |
| Database and migrations | PostgreSQL, SQLAlchemy, Alembic | Proposed |
| Server and load testing | Pytest, k6 | Planned |
| Integrated environment | Docker Compose | Planned |
| Version control and task management | GitHub, YouTrack | In use |

The earlier design documents discuss Vite. The current website uses Next.js under `frontend/trial/web/`. The original `frontend/src/` directory preserves the initial implementation plan.

## Team Responsibilities

The following table defines the planned individual responsibilities and deliverables.

| Team member | Area of responsibility | Planned deliverables |
|---|---|---|
| Aibekuly Alibi | Database and reservation module | ER diagram, migrations, reservation creation and cancellation API, overlap prevention, integration tests, and load tests |
| Akhmetov Nurali | Administrative server functionality | Roles and permissions, club and schedule management, reporting, and verification of administrative operations |
| Mansur Urynbassar | Visitor and administrator interfaces | UX mockups, application screens, API integration, event-calendar interface, and verification of user scenarios |

Tasks are managed in the shared YouTrack project using the **ECR** prefix. Task identifiers are included in branch names, commit messages, and Pull Request descriptions to connect planned work with repository changes.

## Verification and Evaluation Overview

The three [shared search tests](frontend/trial/shared/search.test.mjs) cover date boundaries, invalid inputs and Russian labels. Chrome checks covered ten viewport widths from 320 to 1440 pixels, search navigation, club preview and a missing page returning HTTP 404. Both clients passed TypeScript checks. The full system evaluation is planned below.

| Area | Planned method | Evaluation criterion |
|---|---|---|
| Reservation workflow | Integration tests for creation and cancellation | Correct changes to reservation status and station availability |
| Concurrent requests | Simultaneous requests for overlapping intervals at the same station | No more than one confirmed reservation |
| Access control | Requests for owned and unowned resources from different roles | No unauthorised access |
| Reporting | Comparison with a controlled data set | Calculated indicators match expected values |
| Performance | API load testing | Response time, throughput, and error rate measured under a defined workload |
| Interface usability | Users complete representative tasks | Task-success rate, completion time, and number of user errors |

Detailed metrics, test conditions, and baseline comparisons are maintained in the project verification and evaluation plan.

## Development Stages

| Stage | Expected outcome |
|---|---|
| Initial evaluation by October 24, 2026 | Project justification, literature and existing-system reviews, requirements, architectural diagrams, UX prototype, and evaluation plan |
| Frontend prototype (ECR-21) | Next.js web screens, Expo search interface and shared validation. Available in this branch. |
| Application foundation | Data model, migrations, authentication, and the club and station catalogue |
| Minimum viable product | Complete reservation workflow, personal account, initial administration panel, and overlap prevention |
| Diploma-version development | Floor layout, event calendar, reporting, and audit log |
| Final evaluation | Test results, refined interface, complete documentation, and a demonstrable system |

Group invitations, teammate matching and tournament management extend the core reservation workflow. Online payments, a loyalty programme, and hardware management are outside the mandatory project scope.

## Start Here

Start with [the client guide](frontend/trial/web/README.md) for the runnable version. The documents below cover the diploma requirements, implementation plans and evaluation criteria.

| Your goal | Read first |
|---|---|
| Understand the project and find deliverables | [Documentation map](docs/README.md) and [PDF design dossier](docs/report/CyberSeat_Alibi_October24.pdf) |
| Develop booking or the shared database | [Backend guide](backend/README.md), [booking requirements](docs/requirements/booking-and-nfr.md) and [transaction architecture](docs/diagrams/architecture.md) |
| Develop administration, access, events or reports | [Server module map](backend/app/modules/README.md) |
| Develop the visitor/admin interface | [Web screens](frontend/trial/web/app/), [mobile entry point](frontend/trial/mobile/App.tsx) and [shared filters](frontend/trial/shared/search.ts) |
| Plan or implement verification | [System checks](tests/README.md), [backend checks](backend/tests/README.md) and [evaluation evidence](docs/testing/README.md) |
| Make a team change | [Contribution guide](CONTRIBUTING.md) and [repository/configuration contract](docs/project/repository-guide.md) |

## Configuration and Local Execution

Use **Node.js 24** and npm. Run each command block from the repository root on the `codex/ECR-21-cyberseat-react` branch. Each client has its own lockfile. Neither client requires database credentials or sample records.

### Website

```sh
npm ci --prefix frontend/trial/web
npm run build --prefix frontend/trial/web
npm start --prefix frontend/trial/web
```

Open [CyberSeat](http://127.0.0.1:3092/) or the [club owner preview](http://127.0.0.1:3092/preview/owner). For live updates during development, run `npm run dev --prefix frontend/trial/web` and use the address printed by Next.js. Set `SITE_URL` before building and starting the website to change the canonical origin and sitemap URLs.

### Mobile Application

```sh
npm ci --prefix frontend/trial/mobile
npm start --prefix frontend/trial/mobile
```

Use the Expo terminal to open the app on a compatible device or emulator.

### Verification

After installing both clients and building the website, run the following checks in a separate terminal.

```sh
node --experimental-strip-types --test frontend/trial/shared/search.test.mjs
npm run typecheck --prefix frontend/trial/web
npm run typecheck --prefix frontend/trial/mobile
cd frontend/trial/mobile
npx expo export --platform android --output-dir dist
```

The root [`.env.example`](.env.example) documents proposed server settings. Keep credentials and local environment files out of version control. Database design (ECR-12), booking services (ECR-22) and administration (ECR-23) remain separate work items.

## Project Resources

- [Main GitHub repository](./)
- [YouTrack Agile board](https://nerybr.youtrack.cloud/agiles/204-1/current)
- [User and Administrator Scenarios](docs/requirements/user-scenarios.md)
- [Alibi's October 24 deliverables](docs/report/alibi-deliverables.md): proposal, critical literature review, technology comparison, booking requirements and architectural diagrams. Team agreement confirmed by Alibi on October 23, 2026.
- [Design dossier (PDF)](docs/report/CyberSeat_Alibi_October24.pdf): readable portrait edition with clickable contents, section navigation, requirement cards and full-page architectural views.
- [ECR-14 repository verification](docs/project/repository-verification.md): authorship, structure, configuration and checks for the initial submission.

## Repository Structure

The runnable clients and shared rules are under `frontend/trial/`. The detailed [repository guide](docs/project/repository-guide.md) maps these paths to the agreed architecture.

```text
cyberseat-booking-system/
|-- .github/pull_request_template.md
|-- .editorconfig
|-- .env.example
|-- .gitattributes
|-- .gitignore
|-- CONTRIBUTING.md
|-- backend/
|   |-- app/
|   |   |-- api/
|   |   |-- core/
|   |   |-- db/
|   |   `-- modules/
|   |       |-- identity/
|   |       |-- catalogue/
|   |       |-- booking/
|   |       |-- administration/
|   |       |-- events/
|   |       `-- reporting/
|   |-- migrations/
|   `-- tests/{unit,integration}/
|-- frontend/
|   |-- trial/
|   |   |-- web/
|   |   |-- mobile/
|   |   `-- shared/
|   |-- src/
|   |   |-- app/
|   |   |-- pages/
|   |   |-- features/
|   |   `-- shared/{api,ui}/
|   `-- tests/
|-- tests/{e2e,load,fixtures}/
`-- docs/{requirements,research,diagrams,ux,testing,project,report}/
```

| Directory | Purpose |
|---|---|
| `backend/` | Planned server modules, migrations and test structure |
| `frontend/trial/` | Next.js website, Expo app and shared search logic |
| `frontend/src/` | Original screen and component plans |
| `tests/` | End-to-end and load-testing materials |
| `docs/requirements/` | Requirements and acceptance criteria |
| `docs/research/` | Literature review and comparison of existing systems |
| `docs/diagrams/` | Architectural diagrams and ER diagram |
| `docs/ux/` | UX mockups and prototype materials |
| `docs/testing/` | Verification plan and test results |
| `docs/project/` | Repository guide, configuration contract and repository verification evidence |
| `docs/report/` | Initial-evaluation and pre-defence reports |

## Current Limitations

The catalogue, teammate listings and tournament calendar start empty. Search validates dates in Kazakhstan time (UTC+5) and does not query live availability. The owner preview stores edits in memory until the page reloads. No submission reaches a moderator.

Authentication, persistent bookings, payments and server-side conflict checks are pending. The earlier [UX simulation](docs/ux/) illustrates reservation scenarios separately. Android export confirms that the app bundles successfully. Physical device testing and end-to-end evaluation remain pending.
