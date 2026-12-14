# Project memory

## Product intent & audience

- **QueueSense AI** – "Smart Campus Location & Crowd Intelligence System" for LCIT Group of Institutions, Bilaspur, Chhattisgarh.
- Explicitly **not** a queue management system: no tickets, waiting lists, bookings, or token generation.
- Core capabilities: QR-based voluntary check-in/out per building+floor, 3D LCIT-inspired campus digital twin, crowd intelligence dashboard with history and AI-style forecasts.
- Audience: campus students/staff (mobile QR scanning) and administrators (dashboard/analytics on desktop).
- All campus locations and crowd data must be clearly marked as placeholder/simulated — never claim real LCIT locations or live measurements.
- Crowd status is check-in-derived only (Green = low, Yellow = moderate, Red = high) with visible disclaimer that QR check-ins don't count every physically present person.
- Intended stack includes FastAPI/Python/MySQL backend; currently frontend-only (React 18/Vite/Tailwind) with client-side persistence since the preview can't run a backend — backend layering deferred.

## Brand personality & voice

- Premium, futuristic "digital twin" aesthetic; confident and intelligent, not playful.
- Copy is honest and transparent: explicitly labels simulated data, "visual reference" captions for photos, and explains the limits of check-in-based crowd estimation.

## Visual design & UX direction

- Dark UI: charcoal backgrounds with subtle cyan and emerald accents; glassmorphism cards; smooth transitions; clean typography.
- Digital twin upgraded to a premium architectural visualization inspired by supplied LCIT photos in `public/assets/lcit/`:
  - Cream/white multi-floor volumes, red vertical architectural sections, deep window grids.
  - Symmetrical academic wings, central entrance massing, landscaped green courtyard, trees, pathways.
  - Six placeholder buildings kept (Engineering Block, Science Block, Library, Admin, Student Hub, Lecture Complex) — names/floors remain unverified placeholders.
- Crowd status via green/yellow/red on floor slabs; buildings and floors selectable with smooth camera focus transitions.
- Building details panel shows the matching supplied LCIT photograph (labeled as visual reference), placeholder identifier, floors, crowd levels, QR codes, check-out controls.
- Tab-based app shell: Digital Twin / QR Check-in / Dashboard & Forecast.
- Charts rendered as inline SVG (dependency-free) with confidence bands on forecast.
- Mobile-friendly QR scanner page with manual code entry fallback.
- Modular structure: `@/` components grouped per feature (3D campus, QR scanner, dashboard, analytics, data layer).
- 3D scene lighting is self-contained (no runtime-downloaded environment maps).

## Decisions, constraints & rationale

- **Upgrade-in-place mandate**: existing QR scanner, anonymous check-ins, 45-min expiry, duplicate prevention, auto-checkout on different floor, dashboard, analytics, and navigation preserved untouched; only the campus visual layer was replaced.
- 3D via React Three Fiber + Three.js; **pinned to React-18-compatible versions: R3F 8 + drei 9** — R3F 9 / drei 10 require React 19 and crash with React 18.
- 3D scene wrapped in an **error boundary** so 3D failures show a fallback instead of blacking out the app.
- Removed drei `Environment preset="city"` (runtime HDRI download risk); in-scene lights only.
- If preview shows stale errors after dependency changes, clear Vite's pre-bundle cache (`.vite` / `node_modules/.vite`); hard refresh browser too.
- html5-qrcode for camera scanning; floor codes like `LCIT-LIB-F1`.
- Accuracy rule: no invented real LCIT building names, exact floor plans, room locations, or coordinates — placeholder identifiers until verified info supplied.
- Simulated sample data follows realistic campus rhythm (hourly/weekly patterns) for plausible history/forecast charts.
- LCIT photographs live in `public/assets/lcit/` and are surfaced in building detail panels only (not claimed as live views).
- Check-ins persisted in browser storage only (client-side demo).

## Open questions & assumptions

- Real LCIT building/floor names, layout, and QR placement unknown — placeholders in use; verified campus info not yet supplied.
- FastAPI + MySQL backend design (API shape, schema, auth) still to be defined when it can be hosted.
- How to generate/deploy real QR codes per physical location (printing, signage) unresolved.
- Forecast model is a simulated "AI" heuristic; real forecasting approach undecided.
- Need to confirm whether check-ins should be tied to user identity/login or remain anonymous per device.
- Whether photo references should also appear outside the building panel (e.g., onboarding/gallery) not yet decided.