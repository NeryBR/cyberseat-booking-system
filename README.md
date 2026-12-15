# CyberSeat

**Find a PC club in Kazakhstan and plan a gaming session with friends.**

CyberSeat is a diploma project at Astana IT University. The goal is to let players compare clubs, reserve adjacent gaming stations and find teammates at the same venue. Club staff will manage equipment, schedules and bookings from one dashboard.

**ECR-21 · Frontend prototype**<br>
This branch contains a Next.js website and an Expo mobile app. Both run without an API key or database. The catalogue is intentionally empty. Live availability, accounts and reservations still require backend integration.

[Web source](frontend/trial/web/) · [Mobile source](frontend/trial/mobile/) · [Shared search rules](frontend/trial/shared/search.ts) · [Design dossier](docs/report/CyberSeat_Alibi_October24.pdf)

![CyberSeat desktop home page in Russian with a city selector, club search, date, start time, duration and group size](docs/ux/cyberseat-web-preview.jpg)

## Run the website

Use **Node.js 24**, npm and Git. For a fresh checkout of the prototype branch, run these commands in a terminal.

```sh
git clone --branch codex/ECR-21-cyberseat-react https://github.com/NeryBR/cyberseat-booking-system.git
cd cyberseat-booking-system
```

Run the following commands from the repository root. Each client has its own lockfile.

```sh
npm ci --prefix frontend/trial/web
npm run build --prefix frontend/trial/web
npm start --prefix frontend/trial/web
```

Open [CyberSeat on port 3090](http://127.0.0.1:3090/). For development with live updates, use `npm run dev --prefix frontend/trial/web` and open the URL printed by Next.js. To change the origin used for canonical links and the sitemap, set `SITE_URL` before building and starting the server.

### Try the prototype

| Screen | What you can do |
| --- | --- |
| [Home](http://127.0.0.1:3090/) | Choose one of 20 cities, enter a club name, pick a date and scroll through hours and minutes. Select 1–5 players and 1–6 hours. |
| [Search](http://127.0.0.1:3090/search) | Submit the home form and inspect the filters in the results URL. Search uses Kazakhstan time (UTC+5). |
| [Club owner](http://127.0.0.1:3090/preview/owner) | Enter an address and amenities, add zones with equipment, station counts and hourly rates, then preview the club page. Reloading clears the form. |
| [Teammates](http://127.0.0.1:3090/players) and [tournaments](http://127.0.0.1:3090/tournaments) | Review the empty states for the selected city. |
| [Sign-in](http://127.0.0.1:3090/login) and [moderation](http://127.0.0.1:3090/preview/admin) | Inspect the interface. Sign-in is disabled and the review queue has no connected submission flow. |
| [Legal documents](http://127.0.0.1:3090/legal/terms) | Switch between Russian and Kazakh drafts of the terms, offer, privacy and cookie policies. |

## Run the mobile app

In a second terminal at the repository root, start the Expo development server.

```sh
npm ci --prefix frontend/trial/mobile
npm start --prefix frontend/trial/mobile
```

Use the Expo terminal to open the app on a compatible device or emulator. The native prototype includes city and time selection, group filters and navigation between clubs, teammates and tournaments. Search results are local empty states. The Android bundle has been exported successfully. Physical device testing is still pending.

## Implementation

| Layer | Technology | Scope |
| --- | --- | --- |
| [Web](frontend/trial/web/app/) | Next.js 16, React 19, TypeScript, Tailwind CSS 4, custom CSS, Framer Motion | Server-rendered pages, responsive navigation, search controls, owner preview and metadata |
| [Mobile](frontend/trial/mobile/App.tsx) | React Native, Expo SDK 58, TypeScript | Native screens and selection panels |
| [Shared](frontend/trial/shared/) | TypeScript | City list, date arithmetic, search validation and Russian labels |
| [Backend](backend/README.md) | FastAPI and PostgreSQL proposed | Design and module scaffolding. The API and database are pending. |

The [original frontend scaffold](frontend/src/) and [UX materials](docs/ux/) remain available for comparison. Earlier design documents describe a Vite setup. The runnable Next.js and Expo clients live under `frontend/trial/` while the team evaluates the migration.

## Verify the build

After installing both clients and building the website, run these checks from the repository root.

```sh
node --experimental-strip-types --test frontend/trial/shared/search.test.mjs
npm run typecheck --prefix frontend/trial/web
npm run typecheck --prefix frontend/trial/mobile
```

To check Android bundling, run the following in a separate terminal from the repository root.

```sh
cd frontend/trial/mobile
npx expo export --platform android --output-dir dist
```

The [shared tests](frontend/trial/shared/search.test.mjs) cover midnight and year boundaries, invalid search inputs and Russian labels. The [frontend verification notes](frontend/trial/web/README.md) describe Chrome checks. Booking concurrency and access control will need separate integration tests.

## Roadmap

1. **Club onboarding** — introduce accounts and role permissions, persist club profiles and publish approved revisions.
2. **Reservations** — show available stations on a floor plan, recheck conflicts on the server and preserve cancellation history. Concurrent requests for the same station and interval must never both succeed.
3. **Group sessions** — find adjacent PCs, share options with friends and reserve the selected group together.
4. **Community** — let players opt into same-club teammate searches and let clubs manage tournament registration, brackets and results.

See the [user scenarios](docs/requirements/user-scenarios.md), [booking requirements](docs/requirements/booking-and-nfr.md), [architecture proposal](docs/diagrams/architecture.md) and [evaluation plan](docs/testing/README.md).

## Diploma project

**Information System for Managing Gaming Station Reservations in Esports Centres**<br>
Astana IT University · Software Engineering · SE-2404<br>
Supervisor — Myrzakerimova Alua

| Team member | Area of responsibility |
| --- | --- |
| Aibekuly Alibi | Database design, reservations and concurrency testing |
| Akhmetov Nurali | Access control, club administration and reporting |
| Mansur Urynbassar | Visitor and administrator interfaces, UX and scenario testing |

[Documentation map](docs/README.md) · [October deliverables](docs/report/alibi-deliverables.md) · [Repository guide](docs/project/repository-guide.md) · [ECR-14 verification](docs/project/repository-verification.md) · [YouTrack board](https://nerybr.youtrack.cloud/agiles/204-1/current) · [Contributing](CONTRIBUTING.md)
