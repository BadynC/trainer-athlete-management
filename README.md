# Arcform

Arcform is a responsive fitness and wellness website built with Expo, React Native Web, and TypeScript. Its dark, electric-blue interface keeps the core training loop—plan, log, review—alongside food, hydration, and coaching tools. The existing iOS/native storage path is retained for a later native app build.

## What works

- Five destinations: Home, Workouts, Body, Nutrition, and AI Coach, with responsive web navigation; Profile is reachable from Home.
- First-run personalization for a name, weekly workout target, hydration target, and weight unit. The profile is saved locally.
- Searchable 44-movement catalog covering strength, cardio, mobility, and core. Every catalog movement has a written technique guide with muscle targets, four steps, common mistakes, a beginner adjustment, and safety notes. Guides use clearly labeled technique schematics, not exercise video.
- Persistent exercise favorites, editable custom workouts, duplicate and reorder actions, and direct links to guides from the catalog, builder, and active sessions.
- Workout logging for sets, reps, optional loads, duration, and a pause/resume/skip rest timer. Partial sessions are saved, too.
- A selectable front/back muscle-group illustration linked to logged sets. Recent training and color-coded tiers reflect saved workout history; tiers are playful set/session/week milestones, not a scientific strength or body-development measure.
- Date-based workout scheduling, cardio/mobility/basketball activity logs, and progress charts for weekly sessions and per-lift load history.
- Manual meal and hydration logs with a seven-day history, recipe ideas, an editable grocery list, and source-linked general nutrition and supplement education.
- A real AI Coach conversation when the secure server is configured. Each request can include the five most recent completed sessions, upcoming schedule, weekly goal, weight-unit preference, and saved exercise names. Messages are persisted locally; supported browsers and native devices provide voice transcription, and assistant replies can be spoken aloud.
- Website data persists in this browser's local storage and stays in that browser profile; it does not sync to other devices. The retained native path continues to use SQLite.

Starter plans, exercise descriptions, and recipe ideas are examples—not individualized programs. Nutrition values are user-entered and not verified. Arcform is not medical advice.

## Run the website

From the repository root:

```sh
cd mobile
npm install
npm run web
```

Open the local URL printed by Expo in a desktop or mobile browser. Web data is saved per browser using local storage. Clearing site data removes those saved records. Coach voice dictation uses the browser's speech-recognition API when supported and requires microphone permission; the browser or its speech provider may process audio. Spoken replies use the browser's speech synthesis when available.

## Build from GitHub with Expo

The Expo app lives in `mobile/` and is linked to the EAS project `@bradync23/arcform`. The `eas.json` development profile creates an installable development build; this project cannot run in Expo Go because it uses native modules.

The source repository is [BadynC/trainer-athlete-management](https://github.com/BadynC/trainer-athlete-management). In Expo:

1. In Expo, open **Settings → Connections → GitHub** and install/authorize the Expo GitHub App.
2. Open the Arcform project’s **Project settings → GitHub**, connect this repository, and set its project root to `/mobile`.
3. Trigger a development build from the Expo Builds page, or use the Expo GitHub App’s build trigger on a pull request.

Expo will build from the connected GitHub commit. Install its development-build link on your phone; signing or device-registration steps may be required for iOS.

## Configure the optional AI Coach

```sh
cd server
npm install
cp .env.example .env
```

Set `OPENAI_API_KEY` and an `OPENAI_MODEL` available to your account in `server/.env`, then run `npm run dev`. The mobile app needs only the server origin in `mobile/.env`:

```dotenv
EXPO_PUBLIC_COACH_API_URL=http://<your-development-host>:8787
```

Set `EXPO_PUBLIC_COACH_API_URL` in `mobile/.env` to the server origin, then restart Expo. The website must be able to reach that server; `localhost` is only appropriate when the server and browser run on the same machine. For a phone or another device, use the development host's reachable LAN address or a deployed HTTPS origin. The provider key remains on the server. An empty or unreachable service produces a visible error; no local or canned AI replies are generated.

The server calls the OpenAI Responses API and has exact-origin CORS for browser clients, a small request-body limit, and an in-memory per-IP request limit. It does **not** have user authentication or durable rate limiting and is not ready to expose publicly. Before production, add authenticated accounts, TLS, persistent abuse controls, provider/data-retention decisions, and operational secret management.

## Data and account boundaries

Personal data is local to this browser or native device and is not protected by an account or synced between devices. The app does not yet include trainer/athlete accounts, shared plans, invitations, a realistic rotatable 3D anatomy asset, exercise videos, AI workout generation, a verified food database, meal-photo recognition, or barcode scanning. Grocery lists and recipes are local/manual examples, not a connected meal planner. Browser local storage is not application-level encrypted. Add a production identity, authorization, encrypted sync backend, suitable licensed exercise/anatomy media, and retention controls before storing data across accounts or exposing coach services publicly.

## Verification

```sh
cd mobile
npx @expo/agent-cli typecheck
npx @expo/agent-cli lint

cd ../server
npm test
npm run typecheck
```

Web JavaScript can be checked with `npx expo export --platform web`. The web app uses browser local storage because the embedded web runtime does not provide the cross-origin isolation required by Expo SQLite. Browser speech APIs vary by browser and may require a secure origin and microphone permission. Native iOS/Android UI and voice still need a separate development build and device validation. A live AI response also requires the service configuration described above.
