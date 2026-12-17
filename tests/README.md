# Verification map

Use Node.js 24 and npm at the repository root. Install both clients with `npm run setup`. Run builds with the website stopped.

| Command | Coverage |
|---|---|
| `npm test` | [Search rules](../packages/search/search.test.mjs), [reservation intervals and seat adjacency](../apps/web/tests/availability.test.mjs), [local links and import boundaries](repository.test.mjs) |
| `npm run verify` | The same tests, Next.js production build and both TypeScript projects |
| `npm start` then `npm run test:browser` in another terminal | [Chrome scenarios](../apps/web/tests/) with fresh local storage, including hit targets, navigation, booking conflicts across tabs, cancellation and tournaments |
| [Android export](../apps/mobile/README.md#check-the-android-bundle) | Expo packaging and shared module resolution |

The Chrome suite uses Playwright Core and an installed Chrome browser with WebGL. These checks run against local demo data. They cannot establish server-side authentication, persistence across devices or database concurrency guarantees.

## Planned verification

| Location | Purpose |
|---|---|
| [API tests](../apps/api/tests/) | Unit tests and integration tests against a disposable PostgreSQL database |
| [End-to-end journeys](e2e/) | Authenticated flows across clients and the API |
| [Load tests](load/) | Throughput and station contention under a defined workload |
| [Fixtures](fixtures/) | Reproducible synthetic inputs |

The [ECR-9 simulation](../docs/ux/tests/) has a separate test harness. Record the environment, revision, workload and limitations of formal evaluations under [docs/testing](../docs/testing/). Keep raw output in ignored artifact directories.
