<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md

## Project Overview
A 2D grid-based map editor built with Next.js (App Router), React, and TypeScript. Designed for non-technical team members to author multi-floor school building layouts and export JSON data for a 3D WebGL viewer.

## Core Architecture & Design Constraints
- **Pure Grid Data Model**: Floor terrain uses a flat 1D array (`tiles: TileType[]`, length `w * h`, indexed via `z * w + x`). Keep `TileType` strictly limited to basic structural primitives (`Empty`, `Floor`, `Wall`).
- **No Wall-Carving or Edge Graphs**: Do not implement dynamic wall-splitting, CSG carving, or vector edge graphs. Doors and windows are placed on `Floor` tiles (leaving gaps in `Wall` tiles) and rendered as standalone `MapProp` assets that include their own frames/sills.
- **Plain Objects Over Classes**: Keep `MapData`, `FloorData`, `MapProp`, and `RoomData` as serializable plain TypeScript interfaces. Implement mutations as pure, immutable helper functions (e.g., `setTile(floor, x, z, tile)`) for clean React state updates and JSON serialization.
- **Separation of Layers**:
  - `tiles`: Structural grid (empty void, walkable floor, solid wall).
  - `props`: Doors, windows, furniture, and wall-mounted/protruding objects anchored to grid coordinates with 90-degree `Direction` (`0 | 1 | 2 | 3`).
  - `rooms`: Metadata/zone overlays (room names, labels) decoupled from the tile array.

## Coding Conventions
- **State Immutability**: Never mutate React state arrays in place (avoid `.splice()`, `.push()` on state). Always use functional state updates (`setMap(prev => ...)`).
- **Canvas Rendering**: Keep 2D grid rendering inside HTML5 `<canvas>` (`MapCanvas2D`) rather than DOM grids to maintain performance on large floor plans.
- **Keep It Simple**: Prioritize low implementation complexity and intuitive UI over CAD-level precision. Avoid introducing heavy state management libraries unless strictly necessary.
