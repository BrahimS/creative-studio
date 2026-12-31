# Creative Studio

A professional digital drawing PWA — React + TypeScript + Vite, Styled Components design system, Firebase backend, offline-first sync via IndexedDB.

## Stack

- **Frontend:** React 19, TypeScript, Vite, styled-components, Zustand, react-router, Canvas 2D + Pointer Events, `vite-plugin-pwa`
- **Backend:** Firebase Auth (email + Google), Cloud Firestore, Firebase Storage, App Check (optional), Security Rules
- **Offline:** IndexedDB (`idb`) working copy + pending-ops queue; Firestore persistent cache

## Getting started

```bash
npm install
cp .env.example .env.local   # see below for local emulators vs real project
npm run dev
```

### Local development with Firebase emulators (no real project needed)

```bash
cp .env.example .env.local   # keep VITE_USE_FIREBASE_EMULATORS=true and the demo project id
npm run emulators            # auth :9099 · firestore :8080 · storage :9199 · UI :4000
npm run dev                  # in another terminal
```

Emulator mode uses `demo-creative-studio` as the project id; App Check and the
persistent Firestore cache are skipped, and `VITE_FIREBASE_API_KEY`/`APP_ID` are
not required. Security rules (`firestore.rules`, `storage.rules`) are enforced
by the emulators exactly as in production. Data lives only in the emulators;
use `firebase emulators:start --import=./seed --export-on-exit` to persist it.

### Firebase setup (real project)

1. Create a project at <https://console.firebase.google.com>.
2. Enable **Authentication → Email/Password** and **Google**.
3. Create a **Cloud Firestore** database and a **Storage** bucket.
4. Register a Web App and copy the config into `.env.local` (`VITE_FIREBASE_*`).
5. Deploy security rules + indexes:
   ```bash
   npm i -g firebase-tools
   firebase login
   firebase use <your-project-id>
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
6. (Optional) App Check: register a reCAPTCHA v3 site, set `VITE_APPCHECK_SITE_KEY`, enforce in Firebase console.

Without `.env.local`, the app still runs — auth/cloud features are disabled and sign-in shows a configuration notice (local-only mode is not enabled since data is user-scoped; configure Firebase to use the app).

### Deploy hosting

```bash
npm run build
firebase deploy --only hosting
```

## Architecture

```
src/
  components/   auth/ canvas/ brushes/ layers/ panels/ common/
  contexts/     AuthContext (Firebase user + profile), ThemeContext (light/dark/system)
  hooks/        useAuth, useFirestore (artwork list), useDrawing, useOnlineStatus
  services/     firebase (init), authService, firestoreService, storageService,
                artworkService (sync orchestration), localDb (IndexedDB),
                exportService (PNG/JPEG/WebP + minimal PDF writer)
  store/        drawingStore (zustand: layers, brushes, viewport, sync state)
  styles/       theme tokens (light + dark), GlobalStyles, styled.d.ts
  types/        user, artwork, brush, layer
  pages/        Landing, Login, Register, ForgotPassword, VerifyEmail,
                Dashboard, Drawing, Profile, Settings
```

### Data model (Firestore)

- `users/{uid}` — profile, preferences, subscriptionPlan
- `users/{uid}/artworks/{id}` — metadata + `storagePath` + `revision` (conflict detection)
- `users/{uid}/brushes/{id}`, `users/{uid}/palettes/{id}`, `users/{uid}/settings/preferences`

Artwork bitmaps/layers live in a native project bundle (`.csproj.json` with layer metadata + PNG data URLs) in Storage at `users/{uid}/artworks/{id}/project.csproj.json`, thumbnails beside it. Firestore holds metadata only.

### Offline & sync

- Every change autosaves to IndexedDB after ~2.5s idle (debounced, non-blocking) and queues a pending op.
- When online, ops flush in order: project bundle → thumbnail → Firestore meta.
- `revision` counters prevent silent overwrites; a newer remote revision marks the artwork `conflict` instead of clobbering it.
- Firestore uses `persistentLocalCache` with multi-tab support.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Typecheck + production build |
| `npm run lint` | oxlint |
| `npm run preview` | Preview build |

## Security notes

- Ownership is enforced by Firestore/Storage rules keyed on `request.auth.uid` — client checks are UX only.
- Storage rules cap file sizes (50 MB project, 20 MB references, 10 MB textures, 5 MB avatar) and whitelist content types.
- No Admin SDK or credentials in frontend code; all config comes from `VITE_*` env vars.
