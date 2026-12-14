# QueueSense AI — Project Audit

**Audit date:** 14 December 2026  
**Scope:** Existing application under `project/`  
**Audit approach:** Read-only inspection of source, configuration, assets, dependency tree, and local verification scripts. No application components or production behavior were changed during this audit.

## Executive summary

QueueSense AI is a small Vite + React + TypeScript single-page demo for an LCIT-inspired campus digital twin. It has three client-side areas: a Three.js/R3F campus view, a QR check-in flow, and a dashboard containing live local check-in counts plus simulated history and forecast charts.

The application is structurally coherent and the production bundle builds successfully. TypeScript also passes. The current product is a convincing interactive prototype, not yet a multi-user campus intelligence system: campus identifiers and 3D positions are explicitly placeholders, QR codes are hard-coded demo values, live counts are voluntary browser-local check-ins, and historical/forecast data is generated in memory with random noise.

The largest missing capability is a backend source of truth. There is no Supabase client, API route, database schema, authentication, server-side QR validation, event history, sensor ingestion, or multi-user synchronization. `@supabase/supabase-js` is declared but not imported anywhere.

## 1. Current architecture

### Application stack

- Vite 7 + React 18 + TypeScript 5.
- Tailwind CSS 3 with a dark glassmorphism visual system.
- React Three Fiber, Three.js, and Drei for the interactive 3D twin.
- `html5-qrcode` for camera scanning.
- Lucide React for icons.
- Supabase client and `qrcode` are installed but currently unused.
- Path alias `@/*` maps to `src/*` in both Vite and TypeScript configuration.

### Entry and component tree

- `src/main.tsx` mounts `App` inside `StrictMode`.
- `src/App.tsx` owns the three-tab shell and wraps the app in `CrowdProvider`.
- `src/components/TwinView.tsx` lazy-loads the 3D scene and hosts the building drawer.
- `src/components/three/CampusTwinScene.tsx` renders the scene, buildings, floors, labels, paths, trees, lighting, camera focus, and orbit controls.
- `src/components/QrScanner.tsx` owns camera lifecycle, manual code entry, scan feedback, and check-in/check-out controls.
- `src/components/dashboard/StatCards.tsx` renders live summary cards, building distribution, floor activity, and legend.
- `src/components/dashboard/Charts.tsx` renders custom SVG charts for simulated hourly, weekly, and forecast data.
- `src/components/BuildingDetailDrawer.tsx` shows building imagery, floors, counts, QR codes, and local check-out controls.
- `src/components/SceneErrorBoundary.tsx` provides a recoverable fallback for 3D rendering failures.
- `src/components/DataDisclaimer.tsx` communicates the prototype/data limitations.

### Data layer

- `src/lib/types.ts` defines the campus, floor, check-in, statistics, history, forecast, thresholds, and color types.
- `src/lib/campusData.ts` hard-codes six placeholder buildings and 19 placeholder floors/QR codes. All floor IDs and QR values are local constants.
- `src/lib/crowdEngine.ts` computes current counts, applies the 45-minute TTL, persists local check-ins, and generates random simulated chart data.
- `src/lib/CrowdContext.tsx` exposes check-ins and actions to the React tree and expires records on a 30-second interval.

### Migration metadata

- `.bolt/config.json` identifies the origin template as `bolt-vite-react-ts`.
- `.bolt/memory.md` confirms the intended product constraints: frontend-only preview, anonymous browser persistence, placeholder campus data, simulated analytics, and a deferred FastAPI/Python/MySQL backend direction. This matches the implementation and should be treated as project context rather than runtime behavior.
- `.bolt/prompt` contains general UI-generation guidance only; it does not add application functionality.

## 2. Feature inventory and status

| Feature | Current status | Evidence / limitation |
|---|---|---|
| Three-tab application shell | Working locally | `App.tsx` switches between Digital Twin, QR Check-in, and Dashboard & Forecast. |
| Interactive 3D campus twin | Working in the build/runtime path | R3F Canvas, OrbitControls, clickable building/floor meshes, HTML labels, lazy loading, and error boundary are implemented. Geometry is an approximation, not a verified survey. |
| Building detail drawer | Working | Opens from building/floor selection and displays supplied photo references, local occupancy, demo QR values, and local check-out. |
| Campus photographs | Wired and referenced | Five PNGs exist under `public/assets/lcit/`; they are reused as building reference imagery. They are not used as textures in the 3D scene. |
| Camera QR scanning | Implemented, environment-dependent | `html5-qrcode` starts the rear camera and debounces decoded values. It requires browser camera permission and a secure context in deployment. |
| Manual QR/code entry | Working for registered demo codes | `findFloorByQr()` trims and uppercases input, then matches hard-coded values. |
| Check-in | Works as a local demo flow | Creates a record with a 45-minute expiry and persists it to `localStorage`. One active location per browser session is enforced by the engine. |
| Check-out | Works locally | Current browser session can expire its own floor check-in from scanner or building drawer. |
| Live crowd calculation | Works for local records | Counts active, unexpired local check-ins by building/floor; thresholds are low `<=3`, moderate `<=8`, high `>8`. It is not a physical headcount. |
| Auto-expiry | Partially working | Initial load filters expired rows; a 30-second interval removes expired rows from React state and storage. Counts do not update continuously at the exact expiry instant. |
| Live synchronization across users/devices | Missing | No server persistence, realtime channel, polling, or cross-tab event handling. |
| Dashboard summary cards | Working from local state | Cards update when the current browser's local check-ins change. |
| Current distribution/floor activity | Working from local state | Derived from `computeStats()`, but only reflects browser-local records. |
| Historical charts | Simulated only | `generateHourlyHistory()` uses a campus-shaped curve plus random noise; data is generated once per mounted chart. |
| Weekly chart | Simulated only | `generateWeeklyHistory()` uses a formula plus random noise and is not backed by event history. |
| Forecast | Simulated heuristic only | Weighted moving average over generated history; no trained model, live features, validation, or persisted forecast. |
| Authentication / roles | Missing | No student/admin identity, authorization, or account/session service. |
| QR code creation/management | Missing | `qrcode` is installed but unused; no QR generation UI or backend registry exists. |
| Sensor/device ingestion | Missing | No sensor, camera analytics, IoT, or physical occupancy input. |

## 3. Detailed audit findings

### Package and dependencies

The declared dependencies are generally consistent with the implemented UI. `@react-three/fiber`, `@react-three/drei`, `three`, `html5-qrcode`, `lucide-react`, React, and Vite are used. The following are currently unnecessary for runtime behavior and should be retained only if they are part of the next planned increment:

- `@supabase/supabase-js`: installed, not imported, and no environment configuration or schema is present.
- `qrcode` and `@types/qrcode`: installed, but no QR generation code exists.

The package is still named `vite-react-typescript-starter` and versioned `0.0.0`, which is inherited starter metadata rather than product metadata. The workspace root also contains a 92-byte lockfile with no packages; the authoritative lockfile is `project/package-lock.json`.

### Three.js / React Three Fiber

The implementation is thoughtfully isolated and lazy-loaded. It includes orbit controls, camera easing, lighting, shadows, responsive DPR bounds, semantic HTML controls, and a class error boundary. Crowd status is communicated through floor-level color strips and markers.

Issues and risks:

- The scene is a stylized massing model created from hard-coded geometry; it is not a geospatial or architectural digital twin.
- `FloorShell` accepts `floorId` but does not use it. `CentralEntrance` accepts `width` but does not use it. These are lint errors and signs of unfinished parameter cleanup.
- Every building renders multiple window meshes and several trees; the production R3F chunk is large (about 925 kB minified before gzip). This is acceptable for a demo but should be profiled on lower-end phones.
- The camera focus loop directly controls the camera while `OrbitControls` also manages the camera. The two behaviors can compete during/after selection and should be coordinated in a later polish pass.
- The `Maximize2` icon is decorative only; there is no maximize/fullscreen action.
- There is no explicit reduced-motion or low-performance rendering mode.

### QR scanning

The scanner has a clear fallback to manual entry and cleans up the scanner on unmount. Unknown values are rejected locally, known values resolve to a building/floor, and duplicate decoded frames are debounced for 2.5 seconds.

Issues and risks:

- Camera failure details are intentionally collapsed to a generic message; users cannot distinguish permission denial, insecure context, missing camera, or an already-running scanner.
- If `start()` fails after the scanner instance is created, the catch path does not explicitly stop and clear that partially started instance before a retry.
- The scanner region remains in the DOM while idle; this is harmless but makes camera lifecycle behavior dependent on the library's DOM handling.
- QR values are trusted only because they are matched against a local constant list. There is no signed token, server lookup, expiration, revocation, or anti-replay mechanism.
- The placeholder input example `LCIT-LIB-F1` does not correspond to any current registered value, which is confusing for first-time testing.

### Check-in / check-out and persistence

The local engine correctly filters expired records, gives each browser a generated session key, prevents the same session from holding duplicate floor check-ins, and checks out a prior location when switching floors. The context refreshes expiration every 30 seconds and the UI exposes both manual and automatic check-out.

Important technical issue:

- `CrowdContext.doCheckIn()` sets a local `result` variable inside the React state updater and returns it immediately. React state updater functions are not a safe synchronous response channel. In current development behavior the updater may execute immediately, but this is not a reliable contract; the caller can receive `{ ok: true }` even when the engine produced an error. The check-in result should be calculated from a stable snapshot or returned from an action design that does not depend on a state updater side effect.

Additional limitations:

- `localStorage` is the only persistence layer. A user can edit or delete check-ins, and every device/browser has an independent dataset.
- Check-ins are not namespaced by authenticated user; the random session key is only a browser-local identifier, not identity or security.
- `checkedInFloorIds` is derived from all records without filtering expiry. Between the exact TTL expiry and the next 30-second cleanup, some UI controls can still treat an expired local record as active even though `computeStats()` excludes it.
- No `storage` event or realtime subscription updates another open tab.
- There is no event history, so real historical charts cannot be reconstructed from current records.

### Crowd logic

Current occupancy is deterministic from the active local check-in array. Building and floor aggregation is straightforward and thresholds are centralized in `types.ts`.

The output should be described as “active voluntary QR check-ins,” not “crowd” without qualification. The app does show this disclaimer in several places, which is good. However, `DataDisclaimer.tsx` says counts come from “voluntary QR check-ins plus simulated sessions,” while the live engine does not create simulated active sessions. Only the historical/forecast charts are simulated. That copy should be corrected in a later content pass.

### Dashboard and forecast

The summary cards and distribution views are connected to the CrowdContext and respond to local check-in changes. The charts are lightweight SVG and avoid an extra charting dependency.

All historical/forecast values are synthetic:

- Hourly history is a Gaussian-style day curve with random noise.
- Weekly totals are a formula with random noise.
- Forecast is a weighted moving average over that generated series, with a manually increasing spread.

This is suitable for demonstrating layout and interaction, but it is not an AI model and should not be presented as a production forecast. The UI disclaimer currently communicates this correctly in the chart copy.

### Styling and responsive design

The design system is consistent: dark background, cyan/emerald/yellow/red status palette, translucent panels, rounded cards, Tailwind breakpoints, tabular numbers, and mobile-hidden tab labels. The main grids collapse at `lg`, dashboard cards use two columns then four on large screens, and the drawer constrains itself to `min(420px, calc(100vw - 2rem))`.

Potential responsive issues to validate manually on real devices:

- The sticky header contains the live badge and three-tab nav; at narrow widths, wrapping may create a tall header and reduced 3D viewport height.
- The 3D scene has a `min-h-[440px]`, which may be tall on small phones.
- The drawer is absolutely positioned over the scene; on short mobile screens it can cover most of the twin and may scroll internally.
- The SVG charts are width-responsive but have no explicit accessibility text/table alternative.
- Camera scanning requires permission and secure deployment context; mobile browser testing is required before treating it as production-ready.
- Several strings contain mojibake such as `Â·`, `â€”`, and `â€¦` in source-rendered UI. This indicates an encoding/import issue and should be corrected before release.

## 4. Build and quality verification

Commands run from `project/`:

| Command | Result |
|---|---|
| `npm.cmd run typecheck` | Passes with no TypeScript errors. |
| `npm.cmd run build` | Passes. Vite transformed 2,205 modules and emitted production assets. |
| `npm.cmd run lint` | Fails with 5 errors and 1 warning. |
| `npm.cmd ls --depth=0` | Dependencies are installed; no missing top-level package was reported. |

Current ESLint findings:

1. Unused `CROWD_COLORS` import in `src/App.tsx`.
2. Unused catch binding `e` in `src/components/QrScanner.tsx`.
3. Unused `useMemo` import in `src/components/dashboard/StatCards.tsx`.
4. Unused `floorId` parameter in `FloorShell`.
5. Unused `width` parameter in `CentralEntrance`.
6. Fast Refresh warning because `CrowdContext.tsx` exports both a component and a hook.

Build warning:

- The main generated bundle is about 525 kB minified and the lazy Three.js chunk is about 925 kB minified. Vite recommends further code splitting or manual chunks. This is a performance warning, not a build failure.

No automated tests, test runner, component tests, integration tests, or end-to-end tests are present.

## 5. Missing backend functionality

The application currently has no backend boundary. A production version needs at least:

- Authenticated users and roles (student, staff/admin, analyst).
- Canonical campus/building/floor records with verified names, coordinates, capacity, and QR identifiers.
- Server-side QR registration and validation, ideally signed or opaque tokens rather than guessable strings.
- Check-in/check-out event table with user/device identity, location, timestamps, source, and audit fields.
- Server-side active occupancy query and aggregation by building/floor.
- Realtime updates or short polling for the digital twin and dashboard.
- Historical aggregation at hourly/daily/weekly granularity.
- A clearly versioned forecast service or scheduled model job, with model metadata and confidence semantics.
- Admin tools for managing locations, QR codes, capacity thresholds, and data-quality state.
- Privacy/retention policy, abuse controls, rate limiting, and observability.
- Environment validation for backend URL and public keys; no secrets in the client bundle.

Supabase is a plausible next backend because its client dependency is already present, but it has not been configured. The schema, RLS policies, auth flow, and migration strategy must be designed before wiring it into the UI.

## 6. Recommended incremental roadmap

### Phase 0 — Stabilize the prototype

1. Fix all ESLint errors and split the context hook if desired to remove the Fast Refresh warning.
2. Fix encoding/mojibake in UI strings and replace the misleading manual QR example.
3. Correct `doCheckIn()` result handling and filter expired records consistently in derived UI state.
4. Add unit tests for `findFloorByQr`, thresholds, duplicate prevention, switching floors, TTL expiry, and forecast determinism/inputs.
5. Add a small device/browser smoke-test checklist for camera permission, scan, manual entry, check-out, reload, and mobile layouts.

### Phase 1 — Establish canonical campus data

1. Confirm LCIT building/floor names, IDs, coordinates, capacities, and photo-to-building mapping with the institution.
2. Replace placeholder labels and QR values only after verification; keep an explicit data-status field for unverified records.
3. Decide whether the 3D scene is a visual wayfinding twin or needs real measured geometry.

### Phase 2 — Add a backend source of truth

1. Choose and configure Supabase or another backend.
2. Add migrations for campuses, buildings, floors, QR codes, users, check-in events, and occupancy aggregates.
3. Add authentication and RLS policies before exposing shared occupancy data.
4. Replace localStorage writes with server actions while retaining a clearly labeled offline/demo fallback if needed.
5. Add realtime or polling updates and server-side expiry/query logic.

### Phase 3 — Make analytics real

1. Persist check-in events and build historical aggregates.
2. Replace random chart generators with API-backed queries.
3. Define what “active estimate” means and how it is measured.
4. Introduce a forecast service only after enough real data exists; measure accuracy and display calibrated confidence.

### Phase 4 — Production hardening

1. Add QR lifecycle management, anti-replay/rate limiting, audit logs, and privacy controls.
2. Add telemetry for scan failures, camera failures, latency, and data freshness.
3. Optimize Three.js chunking and low-end-device rendering.
4. Add accessibility verification, keyboard/focus behavior for 3D overlays, chart alternatives, and real-device responsive testing.
5. Update package/product metadata, deployment documentation, environment examples, and CI checks.

## Phase 3 backend foundation update — 14 December 2026

An independent backend foundation was added under `backend/`; the React frontend and its local crowd engine were not modified or connected.

### Added backend files and capabilities

- FastAPI application entry point with CORS configuration, `/health`, Swagger `/docs`, and ReDoc `/redoc`.
- Environment-based settings with a safe SQLite development default and MySQL-ready `DATABASE_URL` configuration.
- SQLAlchemy models for `buildings`, `floors`, `qr_locations`, `anonymous_sessions`, and `check_ins`.
- Pydantic schemas with validation and QR normalization.
- QR registration and validation routes that reject unknown, inactive, or disabled locations.
- Check-in creation, duplicate active-check-in rejection, one-active-location-per-anonymous-session switching, manual checkout, active-state lookup, and explicit expiry processing.
- Building/floor crowd endpoints using configured capacities and low/moderate/high activity bands. Responses explicitly identify the values as voluntary check-in estimates.
- `requirements.txt`, `.env.example`, backend `.gitignore`, setup/run instructions, endpoint documentation, and isolated SQLite pytest coverage.

### Verification status

- Python AST parsing passed for all 19 backend Python files.
- The backend test suite was created but could not be executed in the current environment because the available embedded Python runtime has no `pip`, FastAPI, SQLAlchemy, or pytest installed. Installing the declared requirements was attempted but the runtime reported `No module named pip`.
- No frontend/backend integration is claimed. MySQL migrations, authentication/authorization, scheduled expiry workers, and production deployment configuration remain future work.

## Audit conclusion

The existing project should be preserved and improved incrementally. Its main user-facing prototype flows are present, the code is reasonably modular, and it builds cleanly. The next safe development step is a small stabilization pass—lint, encoding, check-in action correctness, expiry consistency, and tests—before introducing backend persistence. Replacing the placeholder campus dataset or adding Supabase should be treated as separate, explicitly scoped phases rather than a rewrite.

## Phase 2 stabilization update — 14 December 2026

The requested bug-fixing and code-quality pass was completed without redesigning the UI, replacing the 3D scene, adding a backend, or removing working features.

### Changes made

- `src/lib/CrowdContext.tsx`
  - Removed the unsafe pattern that mutated a local result variable inside a React state updater and then returned it synchronously.
  - Check-in and check-out actions now operate from a ref-backed current snapshot, return reliable check-in success/error results, and keep the ref and React state synchronized.
  - Expiration cleanup and manual refresh update the same current snapshot.
  - Fast Refresh warning was resolved by keeping the provider/context in this module and moving the hook to `src/lib/useCrowd.ts`.
- `src/lib/useCrowd.ts`
  - Added the dedicated `useCrowd` hook module so provider and hook exports follow the existing React Fast Refresh convention.
- `src/lib/crowdEngine.ts`
  - `checkedInFloors()` now filters both expiry and the current browser session, so the UI does not show another session’s location as the current user’s active location.
  - Existing engine-level duplicate prevention, one-location-per-session behavior, manual checkout, and active-count filtering remain intact.
- `src/components/QrScanner.tsx`
  - Blank scan results now produce an actionable error.
  - Duplicate handling is delegated to the corrected check-in action so the UI receives the real engine error instead of relying on a pre-check that could be stale or overly broad.
  - Failed camera starts now stop and clear partially initialized scanner instances before retry.
  - Unused error binding was removed.
- `src/App.tsx`, `src/components/TwinView.tsx`, `src/components/BuildingDetailDrawer.tsx`
  - Updated hook imports after the Fast Refresh split and removed an unused import.
- `src/components/dashboard/StatCards.tsx`
  - Removed an unused `useMemo` import.
- `src/components/three/CampusTwinScene.tsx`
  - Removed unused component parameters that were producing lint errors; scene behavior is unchanged.

### Dependency review result

No dependencies were removed. `@supabase/supabase-js` remains a planned backend integration dependency, and `qrcode` plus `@types/qrcode` remain useful for the planned QR generation/management phase. None are currently imported, so they add bundle/install surface but removing them now would make the next planned increments less direct. They should be removed later only if the backend and QR-management decisions move to different tooling.

### Phase 2 verification

- `npm.cmd run typecheck` — passed.
- `npm.cmd run lint` — passed with no errors or warnings.
- `npm.cmd run build` — passed.
- Production build still reports the existing large Three.js chunk warning; this is unchanged and is not a build failure.
- Local browser smoke check — app loaded and QR Check-in tab rendered successfully. The browser session was stopped by the user before manual QR entry, checkout, and expiration interactions could be completed.
- Camera permission/hardware scanning — not fully verified in this environment because it requires a real permission-capable device/browser interaction.

### Remaining issues after Phase 2

- There is still no automated test runner or unit-test suite. Engine rules should be covered before backend integration.
- LocalStorage remains the only source of truth; there is no cross-device synchronization or event history.
- Exact expiry cleanup still runs on the existing 30-second interval; active calculations filter timestamps correctly, while React UI state is refreshed at the next cleanup tick.
- The camera scanner still depends on browser permission and secure deployment context.
- Supabase and QR generation dependencies remain unused until their planned phases begin.
- The large Three.js chunk and the placeholder/simulated campus/analytics data remain as documented prototype limitations.

## Phase 3.1 MySQL read-only setup update — 14 December 2026

The backend configuration was adapted for the existing XAMPP MySQL database `queuesense_ai` using `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` environment variables. The backend now builds its PyMySQL SQLAlchemy URL from those values and does not contain a password in source code.

Startup table creation was removed. The service no longer calls `Base.metadata.create_all()` against MySQL, and no migration or destructive schema operation was performed. The new read-only endpoints are:

- `GET /health` — executes `SELECT 1` and reports database connectivity.
- `GET /api/buildings` — active buildings.
- `GET /api/buildings/{building_id}/floors` — active floors for a building.
- `GET /api/qr/{qr_code}` — enabled QR location with floor and building details.

Database exceptions return HTTP 503 with a generic database-unavailable message. Unknown buildings/QR codes return 404, and disabled/inactive QR locations return 409/404 as appropriate. The React frontend remains unchanged and is not connected to this backend yet.

## Vercel deployment preparation update — 14 December 2026

The backend is deployment-ready in structure but has not been deployed. Vercel should use the GitHub repository root `QueueSense-AI` with **Root Directory = `backend`** for a separate backend project. Under that root, the official FastAPI entrypoint is `app/main.py`, exporting the FastAPI instance named `app`. The existing `app.*` imports resolve correctly because Vercel runs from the configured backend root.

Added deployment preparation:

- `backend/.python-version` pins Python 3.12.
- `backend/requirements.txt` now directly declares Pydantic alongside FastAPI, SQLAlchemy, PyMySQL, and pydantic-settings.
- `backend/README.md` documents Vercel project settings, environment variables, secret handling, preview deployment, and endpoint verification.

No `vercel.json` was added because it is unnecessary for this standard `app/main.py` layout when the Vercel Root Directory is `backend`. No frontend files, API paths, MySQL tables, or credentials were changed. No successful Vercel deployment is claimed.

Missing database variables fail gracefully: the app can import without a password, while `/health` returns `503` until the Vercel environment variables are configured. The local `backend/.env` file was not read or exposed during this preparation.
