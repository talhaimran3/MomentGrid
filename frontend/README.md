# MomentGrid Frontend

React + Vite. Run npm install, then npm run dev. The development server proxies /api to the local Node backend. The initial screen checks API liveness; no dashboard workflows are implemented yet.

Individual feature directories are reserved under src/features/. UI feature code should not contain provider credentials or call private external APIs directly.
