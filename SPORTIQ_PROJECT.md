# SportIQ — Project Context Document
**Last updated:** 2026-04-08  
**Purpose:** Reference file for Claude and the developer to maintain context across sessions.

---

## 1. What We Are Building

**SportIQ** is an open-access web tool that allows coaches, S&C staff, and athletic trainers to upload GPS tracking data exported from any device (Catapult, STATSports, Polar, etc.), analyze it visually, and receive AI-generated coaching insights.

**Portfolio goal:** Demonstrate senior data analyst capabilities — data pipeline design, statistical analysis, AI integration, and professional UI/UX.

**Not a SaaS yet.** No monetization. No login required (for now). Focus is on clean architecture and impressive functionality.

---

## 2. Target User

- Strength & Conditioning coaches
- Athletic trainers
- Performance analysts
- Works for: lacrosse, soccer, rugby, basketball, or any sport with GPS data exports

---

## 3. Core Design Principles

- **Sport-agnostic** — no hardcoded sport logic. Everything adapts to what the data contains.
- **Device-agnostic** — works with any CSV/Excel GPS export regardless of column names.
- **No login required** — open access. SQL database kept for future scalability.
- **Correct aggregations** — metrics are classified by type, not by sport.
- **Catapult-inspired UI** — dark header, left sidebar (activity list), tabbed main panel.

---

## 4. Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python — FastAPI |
| Database | SQLite (via Python sqlite3) |
| AI | Smart template engine (rule-based, swappable for any LLM later) |
| Frontend | React + TypeScript + Vite |
| Charts | Recharts (or similar) |
| Styling | Tailwind CSS |

---

## 5. Architecture

```
sportiq/
├── backend/
│   ├── main.py                  FastAPI app, CORS, router registration
│   ├── config.py                Env vars (ANTHROPIC_API_KEY, DB path)
│   ├── database.py              SQLite schema + all DB functions
│   ├── analyzer.py              Core stats engine (sport-agnostic)
│   ├── ai_explainer.py          Claude API integration
│   └── routers/
│       ├── uploads_router.py    File upload, preview, analyze
│       ├── reports_router.py    Save and retrieve reports
│       └── baselines_router.py  Rolling baseline management
│
└── frontend/
    └── src/
        ├── pages/
        │   └── DashboardPage.tsx       Main single-page view
        ├── components/
        │   ├── layout/
        │   │   ├── Header.tsx          Dark top bar (SportIQ branding)
        │   │   └── Sidebar.tsx         Activity list (left panel)
        │   ├── tabs/
        │   │   ├── SummaryTab.tsx      Donut charts + metric bars
        │   │   ├── PeriodsTab.tsx      Breakdown by period/half/quarter
        │   │   └── AthletesTab.tsx     Per-player ranked table
        │   └── upload/
        │       └── UploadModal.tsx     File upload + column selection flow
        ├── api/
        │   └── client.ts               All API calls to backend
        └── context/
            └── ActivityContext.tsx     Selected activity + comparison state
```

---

## 6. Database Schema

```sql
-- Stores each uploaded activity
CREATE TABLE activities (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL,          -- e.g. "Game 1", "Practice 04.06"
    date            DATE,
    activity_type   TEXT,                   -- "Game", "Practice", "Training"
    sport           TEXT,                   -- auto-detected or user-labeled
    filename        TEXT,
    period_col      TEXT,                   -- detected period column name
    player_col      TEXT,                   -- detected player column name
    uploaded_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Stores processed stats per player per period per activity
CREATE TABLE activity_stats (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    activity_id     INTEGER REFERENCES activities(id),
    player          TEXT,
    period          TEXT,                   -- "Period 1", "1st Half", "Q1", etc.
    metric          TEXT,
    value           REAL
);

-- Rolling baseline per player per metric
CREATE TABLE baselines (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    player      TEXT,
    metric      TEXT,
    avg_value   REAL,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(player, metric) ON CONFLICT REPLACE
);

-- AI-generated reports linked to an activity
CREATE TABLE reports (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    activity_id INTEGER REFERENCES activities(id),
    title       TEXT,
    summary     TEXT,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 7. Analyzer Logic — Sport-Agnostic Aggregation

Metrics are classified by column name pattern. No sport-specific code.

| Rule | Aggregation | Examples |
|---|---|---|
| Name contains `max`, `peak` | MAX | Max Velocity, Max Acceleration |
| Name contains `per minute`, `/min`, `ratio`, `percentage`, `%` | MEAN | Meterage Per Minute, Work Rest Ratio |
| Everything else | SUM | Distance, Player Load, Sprint Efforts, Impacts |

**Period detection:** The analyzer scans column names for common period indicators (`period`, `half`, `quarter`, `session`, `set`) and auto-detects the period column. Falls back to any low-cardinality text column.

**Player detection:** Scans for `player`, `name`, `athlete` in column names.

---

## 8. User Workflow

```
1. Land on Dashboard (no login)
2. Click "Upload" → select CSV/Excel file
3. Backend parses file → returns detected columns, player col, period col
4. User confirms or adjusts selections
5. Backend computes stats (SUM/MAX/MEAN per metric type)
   → aggregates by player + period
   → stores raw stats in activity_stats table
   → detects spikes vs baseline (≥40% above rolling avg)
6. Dashboard updates:
   - Sidebar: new activity appears in list
   - Summary tab: donut charts (vs baseline %) + metric bars
   - Periods tab: same metrics broken down per period
   - Athletes tab: ranked table per player
7. AI summary generated via Claude API
8. Report saved to DB
```

---

## 9. Comparison & Filter System

### Comparison Modes (Priority Order)
1. **Activity vs Activity** — side-by-side two selected activities
2. **Activity vs Season Average** — current vs average of all uploaded activities
3. **Player trend across activities** — line chart of a metric over time
4. **Position group breakdown** — within one activity (ATT vs MID vs DEF)

### Filter Dimensions
- **Level 1 — View mode:** Single activity | Compare two | Trend over time
- **Level 2 — Player scope:** All players | By position | Individual player
- **Level 3 — Period scope:** Full activity | Specific period(s) only

### UI Filter Controls
- Activity selector (dropdown or sidebar click)
- Date range picker
- Activity type filter (Game / Practice / Training)
- Position filter (auto-populated from data)
- Period multi-select

---

## 10. Dashboard UI — Catapult-Inspired Layout

```
┌─────────────────────────────────────────────────────────────┐
│  [SportIQ]   Reporting ▼    Settings    Upload +            │  ← dark header
├──────────────┬──────────────────────────────────────────────┤
│ Activities   │  Activity Report    [vs] [filter] [export]   │
│              │  ─────────────────────────────────────────── │
│ Filter name  │  Summary | Periods | Athletes                 │
│ Filter type  │                                               │
│ Filter date  │  ┌─── MD Comparison ───────────────────────┐ │
│              │  │  [Volume 100%] [Overall 71%] [Intens 71%]│ │
│ > Game 12    │  │    donut        donut         donut      │ │
│   Game 11    │  └──────────────────────────────────────────┘ │
│   Game 10    │                                               │
│   Practice   │  Distance  ████████░░  92%   m/min ████  69% │
│   Game 9     │  HS Dist   ████░░░░░░  38%   ...            │
│   ...        │                                               │
└──────────────┴──────────────────────────────────────────────┘
```

---

## 11. Key Decisions Made

| Decision | Choice | Reason |
|---|---|---|
| Auth | Removed for now | Portfolio focus — show the data product, not auth boilerplate |
| AI Summary | Rule-based template engine | No API cost, always works, swappable for Groq/Gemini/Claude in future |
| DB | Keep SQLite | Lightweight, sufficient, easy to demo locally |
| Aggregation | Pattern-based (not sport-specific) | Works for any sport/GPS device |
| Period structure | Auto-detected from data | Handles halves, quarters, periods, sets |
| Comparison priority | Activity vs Activity first | Most visual impact for portfolio |
| UI reference | Catapult Reporting dashboard | Industry-standard layout coaches recognize |

---

## 12. Current State of Codebase (as of 2026-04-08)

### sportiq/backend — EXISTS, NEEDS FIXES
- `main.py` — working FastAPI setup, needs auth removed
- `database.py` — schema too tied to users/teams, needs rebuild per new schema
- `analyzer.py` — exists but aggregation logic is wrong (sums everything)
- `ai_explainer.py` — to be replaced with template-based `summarizer.py` (no API dependency)
- `routers/uploads_router.py` — upload broken, auth-dependent
- `routers/reports_router.py` — working but auth-dependent
- `routers/baselines_router.py` — working but auth-dependent

### sportiq/frontend — EXISTS, NEEDS REBUILD
- Auth pages (Login, Register, Onboarding) — to be removed from routing
- DashboardPage — exists but needs full UI redesign
- Components (upload, analysis tabs) — partial, need rework

### Data_analysis_tool/ — DEPRECATED
- Original Streamlit prototype. Reference only. Do not modify.

---

## 13. Build Order

```
Phase 1 — Backend Foundation
  [x] Fix analyzer.py — correct SUM/MAX/MEAN classification  ← DONE (2026-04-08)
  [ ] Rebuild database.py — new schema (activities, activity_stats, baselines, reports)
  [ ] Fix uploads_router.py — remove auth, fix broken upload flow
  [ ] Update main.py — remove auth middleware and routes

Phase 2 — Frontend Rebuild
  [ ] Strip auth pages and routing
  [ ] Build Header + Sidebar layout (Catapult style)
  [ ] Build SummaryTab (donut charts + metric bars)
  [ ] Build PeriodsTab (per-period breakdown)
  [ ] Build AthletesTab (ranked player table)
  [ ] Build UploadModal

Phase 3 — Comparisons
  [ ] Activity vs Activity view
  [ ] Activity vs Season Average (MD % comparison)
  [ ] Player trend chart (line over activities)
  [ ] Position group breakdown

Phase 4 — Polish
  [ ] Rule-based summary engine (summarizer.py)
  [ ] Export report
  [ ] Responsive layout
```

---

## 15. Session Log

### Session 2026-04-08
**Completed:**
- Defined full architecture, workflow, and filter/comparison system
- Decided to remove auth (open access, keep SQLite for future)
- Decided on rule-based template engine instead of Claude API (no cost, swappable later)
- Rewrote `analyzer.py` from scratch — sport-agnostic SUM/MAX/MEAN classification verified against real lacrosse data

**Next session starts at:**
`database.py` — rebuild schema (activities, activity_stats, baselines, reports tables)

---

## 14. Sample Data Available

- File: `Lacrosse/lacrosse_anonymized.xlsx`
- Shape: 1,148 rows × 33 columns
- Players: 23 (anonymized as Player_01 to Player_23)
- Activities: 12 games
- Periods: Warm-up, Period 1–4
- Key columns: Player Name, Period Name, Position, Type of Activity, Activity + 28 metrics
