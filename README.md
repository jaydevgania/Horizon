# Horizon — Synapse AI

> **Synapse AI** is a visual, DAG-based learning intelligence system that transforms unstructured learning into a structured, dependency-driven graph. It enables users to map skills, track progress, and follow optimised learning paths using real-time feedback and emergent AI-driven suggestions.

![Synapse AI Screenshot](https://github.com/user-attachments/assets/96fcfedc-4938-4739-9bc8-650575ab8219)

---

## Features

| Feature | Description |
|---------|-------------|
| 📊 **Visual DAG Graph** | Drag-and-drop skill nodes on an infinite canvas powered by React Flow |
| ➕ **Skill Management** | Add / edit / delete skills with name, description, category, difficulty, estimated hours, tags, notes, and learning resources |
| 🔗 **Dependency Edges** | Connect skills to form prerequisite relationships; cycle detection prevents invalid graphs |
| �� **Progress Tracking** | Mark each skill as *Not Started*, *In Progress*, or *Completed* with one click |
| 🗺️ **Optimised Learning Path** | Topological sort surfaces skills in dependency-first order with quick Start / Complete actions |
| 🤖 **AI Suggestions** | Rule-based engine analyses your graph state and surfaces contextual recommendations (next skill, unmet dependencies, isolated nodes, missing resources, encouragement) |
| 📈 **Dashboard** | At-a-glance stats: completion %, hours tracked, category breakdown, recently completed skills |
| 💾 **Persistent State** | Graph is persisted to `localStorage` via Zustand — no backend required |
| 🎬 **Demo Mode** | Load a pre-built web-dev learning graph with a single click |

---

## Tech Stack

- **Next.js 16** (App Router, client components)
- **React Flow 11** — DAG canvas & edge management
- **Zustand 5** — global state with `localStorage` persistence
- **Tailwind CSS 4** — utility-first dark-mode UI
- **TypeScript 5** — end-to-end type safety
- **Lucide React** — icon set
- **Jest + ts-jest** — unit tests for graph algorithms

---

## Getting Started

```bash
cd synapse-ai
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm test           # run unit tests
```

---

## Project Structure

```
synapse-ai/
├── app/
│   ├── components/
│   │   ├── graph/
│   │   │   ├── GraphCanvas.tsx    # React Flow canvas + auto-layout
│   │   │   └── SkillNode.tsx      # Custom node component
│   │   ├── sidebar/
│   │   │   └── SkillSidebar.tsx   # Add/Edit/View skill panel
│   │   ├── dashboard/
│   │   │   ├── Dashboard.tsx      # Progress stats + charts
│   │   │   └── LearningPath.tsx   # Ordered path + AI suggestions
│   │   └── ui/
│   │       └── Header.tsx         # Top navigation bar
│   ├── lib/
│   │   └── graph.ts               # Topological sort, cycle detection, AI engine, stats
│   ├── store/
│   │   └── synapseStore.ts        # Zustand store (CRUD + UI state)
│   ├── types/
│   │   └── index.ts               # TypeScript interfaces
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
└── __tests__/
    └── graph.test.ts              # 31 unit tests for graph algorithms
```

---

## Core Algorithms

### Topological Sort (Kahn's Algorithm)
Skills are ordered so that every prerequisite appears before the skills that depend on it. This powers both the Learning Path view and the AI suggestion engine.

### Cycle Detection
Before adding any dependency edge, a DFS from the target node checks whether the source is reachable. If so, the edge is rejected to keep the graph a true DAG.

### AI Suggestion Engine
The `generateAISuggestions` function analyses the current graph state each render and surfaces up to 6 prioritised suggestions:
- **Next skill** — ready-to-start skills whose prerequisites are all completed
- **Missing dependency** — in-progress skills with incomplete prerequisites
- **Optimisation** — isolated nodes, skills without resources
- **Encouragement** — completion milestones
