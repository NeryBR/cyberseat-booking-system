# CyberSeat web

This is the Next.js application for the Orbit Arena demo. It runs independently of Expo and the planned API. The [shared rules](../../packages/search/) live outside this directory, so keep the repository layout intact when building the website.

![Orbit Arena with five adjacent stations selected and the price for three hours](../../docs/ux/cyberseat-hall.jpg)

## Run from this folder

Use Node.js 24 and npm. For a clean production build run the commands below with any previous instance from this folder stopped.

```sh
npm ci
npm test
npm run build
npm run typecheck
npm start
```

Open [the home page](http://127.0.0.1:3092/). For development use `npm run dev` and follow the address in the terminal. Set `SITE_URL` before building to override the default origin used for canonical URLs and the sitemap.

## Code map

| Path | Responsibility |
|---|---|
| [app](app/) | App Router entry points, metadata, page composition and errors |
| [src/features](src/features/) | Home, catalogue, booking, teams, tournaments, identity, owner and legal screens |
| [src/shared](src/shared/) | Header and page registry, common styles, search controls |
| [src/scenes](src/scenes/) | Lazy-loaded Three.js renderers and interaction controls |
| [public](public/) | Locally served artwork, fonts and licences |
| [tests](tests/) | Unit tests for seat selection and Chrome regression tests |

The `@/` alias resolves to `src/`. Both clients use the same [search module](../../packages/search/search.ts), exposed here as `@cyberseat/search`.

## Booking flow

Search filters travel in the results URL. The catalogue reads local visits and computes occupancy for the selected interval. The hall and the numbered controls feed the same selection. When the player confirms, the booking feature checks the current stored visits again.

- [Availability](src/features/booking/availability.ts) implements overlap and adjacent-seat selection for the demo’s two rows of five.
- [Visits](src/features/booking/visits.ts) handles browser persistence. [Booking](src/features/booking/booking.tsx) coordinates the hall, confirmation, history and cancellation.
- [Hall](src/scenes/hall/) renders the selection. Without WebGL, use the numbered controls.

Try [Orbit Arena](http://127.0.0.1:3092/club/orbit) in two tabs of the same browser profile and inspect [My bookings](http://127.0.0.1:3092/bookings). Switching the hostname, port, browser or device gives a different storage context. Local checks cannot enforce ownership or synchronise separate devices.

## Team data

The [roster adapter](src/features/teams/roster.ts) is the common access point for the lobby, teammate posts and tournament importer. A tab remembers the selected lobby ID in session storage. The roster lives in local storage under that ID. The tournament copies a roster into its own application so later lobby changes cannot overwrite a submitted lineup.

## Browser checks

With the production site running, open a second terminal in this directory. Install Google Chrome with WebGL support before running the suite.

```sh
npm run test:browser
```

The tests use fresh browser contexts. They exercise card interactions, routes, a club preview, overlapping submissions, cancellation, teammate recruitment and the bracket. Run `npm run test:cards` for the carousel alone. To test another local port, set `TEST_PORT` for the tests and start the server on that same port.
