# NexusMark — AI Vectorized Bookmark Library

A minimalist, intelligent bookmark library powered by **local 384-dimensional vector embeddings** and **Cosine Similarity search**. Find any saved link by concept and intent, not just exact keywords.

## Features

- **Semantic Vector Search** (`Cmd+K`) — Type natural language queries like *"tool for generating color palettes"* and find the right bookmark instantly
- **384-Dimensional Local Vector Engine** — 100% client-side, zero API keys, sub-2ms search latency
- **Hybrid Scoring** — Combines vector cosine similarity with keyword boosting
- **Brand-Themed Cards** — Each bookmark card reflects the website's brand color
- **LocalStorage Persistence** — Add and vectorize custom bookmarks on the fly
- **Minimalist Book Paper UI** — Clean, distraction-free reading-first design

## Tech Stack

| Layer | Technology |
|:---|:---|
| Core | HTML5, Vanilla JavaScript (ES Modules) |
| Styling | Vanilla CSS — Custom Design Tokens, Minimal Light Theme |
| Vector Engine | Custom 384-Dimensional Concept Embedding + Cosine Similarity (no external API) |
| Storage (Phase 1) | Browser LocalStorage |
| Storage (Phase 2) | Supabase PostgreSQL + `pgvector` |

## Project Structure

```
├── index.html              # Main entry point
├── css/
│   ├── main.css            # Design tokens, base styles
│   ├── components.css      # Component layout & cards
│   └── animations.css      # Transitions & micro-interactions
└── js/
    ├── app.js              # App bootstrap & state
    ├── bookmarksData.js    # Phase 1 hardcoded dataset
    ├── vectorEngine.js     # Vector math engine
    ├── searchModal.js      # Cmd+K spotlight modal
    └── uiRenderer.js       # DOM rendering
```

## Running Locally

```bash
npx http-server -p 3000
```

Then open [http://localhost:3000](http://localhost:3000).

## Searching

- Press **`Cmd+K`** (or **`Ctrl+K`**) to open the search modal
- Type a concept or intent — e.g. *"API testing"*, *"vector database"*, *"color palette"*
- Use `↑` / `↓` to navigate results, `Enter` to open, `Esc` to close

## Roadmap

- **Phase 1 (Current)** — Local vector search, hardcoded dataset, LocalStorage sandbox
- **Phase 2** — Supabase backend, user authentication, cloud sync
- **Phase 3** — Chrome Extension for 1-click bookmark saving with auto AI summarization

## Docs

- [`PRD_RECOMMENDATIONS.md`](./PRD_RECOMMENDATIONS.md) — Product Requirements & Architecture
- [`TECH_STACK_DEEP_DIVE.md`](./TECH_STACK_DEEP_DIVE.md) — In-depth engineering rationale
- [`WALKTHROUGH.md`](./WALKTHROUGH.md) — Feature summary & user guide
