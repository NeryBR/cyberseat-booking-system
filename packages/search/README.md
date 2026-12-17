# Shared search rules

The [web](../../apps/web/README.md) and [mobile](../../apps/mobile/README.md) clients import [search.ts](search.ts) directly. Keep this module independent of React, storage and network APIs. Both clients can test the same rules without starting a server.

- `defaults(now)` returns a filter set plus the current local date in UTC+5. Pass epoch milliseconds to reproduce a particular instant.
- `valid(filters, now)` checks the selected city, date, time, session length, party size and query length. Starts must be in the future, from today through 60 days ahead. Durations are whole hours from 60 to 360 minutes. Groups have one to five players. Queries can contain up to 120 UTF-16 code units.
- `shift` moves a date by calendar days. `quantity`, `pad` and `range` support the two filter interfaces.

Validation checks the requested search parameters. Only a booking service with access to current inventory can guarantee availability across users.

Run the [tests](search.test.mjs) from the repository root with Node.js 24. They require no package installation.

```sh
node --test packages/search/search.test.mjs
```
