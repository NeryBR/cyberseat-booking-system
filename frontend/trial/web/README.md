# CyberSeat frontend trial (ECR-21)

This isolated Next.js and Expo experiment retains the existing scaffold for comparison. Adoption of Next.js in place of the proposed Vite setup is pending team review.

Run from frontend/trial with Node 24 and npm.

```sh
node --experimental-strip-types --test shared/search.test.mjs
npm ci --prefix web
npm run build --prefix web
npm start --prefix web
```

Open http://127.0.0.1:3090. Set SITE_URL before building for a different canonical origin. Use npm run typecheck --prefix web after the build.

Mobile commands from the same directory

```sh
npm ci --prefix mobile
npm run typecheck --prefix mobile
cd mobile
npx expo export --platform android --output-dir dist
npm start
```

Search builds a URL with filters in Kazakhstan local time. All directories are empty. Owner previews use browser memory and clear on reload. Sign-in, moderation, live availability, reservations and payment require future server integration. Legal texts are drafts. No production credentials or user records are required.

Chrome checks covered home widths from 320 to 1440, city choice, opening notifications, date and time selection, group size, search navigation, an unknown route returning 404, and a two-zone club preview. Android export verifies bundling only.

