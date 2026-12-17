# CyberSeat mobile

[App.tsx](App.tsx) is the React Native client for Expo. In the Clubs tab, choose a city, club name, date, start time, session length and group size. Submitting the form validates the filters against Kazakhstan time. Search results, teammates and tournaments currently display empty states. All selections last for the current session.

The mobile client reads [the shared search rules](../../packages/search/README.md) directly. [Metro](metro.config.js) watches that directory so edits reach the running client. Keep the repository layout intact when running the app.

## Run locally

Use Node.js 24 and npm in `apps/mobile`. The mobile and web clients have separate dependency locks.

```sh
npm ci
npm run typecheck
npm start
```

## Check the Android bundle

```sh
npx expo export --platform android --output-dir dist
```

Exporting verifies that Metro can resolve the shared module, code and image asset. To check touch interactions, run the client on an Android device or emulator.
