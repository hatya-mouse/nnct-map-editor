# AGENTS.md

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project Overview
A 2D grid-based map editor built with Next.js (App Router), React, and TypeScript. Designed for non-technical team members to author multi-floor school building layouts and export JSON data for a 3D WebGL viewer.

### Core Architecture & Design Constraints
- **Pure Grid Data Model**: Floor terrain uses a flat 1D array (`tiles: TileType[]`, length `w * h`, indexed via `z * w + x`). Keep `TileType` strictly limited to basic structural primitives (`Empty`, `Floor`, `Wall`).
- **Grid Scale**: Each grid cell represents `0.25m × 0.25m` (`4 cells = 1.0m`, matching major grid lines every 4 cells; see `.agents/architecture/grid-cell-scale.md`).
- **No Wall-Carving or Edge Graphs**: Do not implement dynamic wall-splitting, CSG carving, or vector edge graphs. Doors and windows are placed on `Floor` tiles (leaving gaps in `Wall` tiles) and rendered as standalone `MapProp` assets that include their own frames/sills.
- **Plain Objects Over Classes**: Keep `MapData`, `FloorData`, `MapProp`, and `RoomData` as serializable plain TypeScript interfaces. Implement mutations as pure, immutable helper functions (e.g., `setTile(floor, x, z, tile)`) for clean React state updates and JSON serialization.
- **Separation of Layers**:
  - `tiles`: Structural grid (empty void, walkable floor, solid wall).
  - `props`: Doors, windows, furniture, and wall-mounted/protruding objects anchored to grid coordinates with 90-degree `Direction` (`0 | 1 | 2 | 3`).
  - `rooms`: Metadata/zone overlays (room names, labels) decoupled from the tile array.

### Coding Conventions
- **State Immutability**: Never mutate React state arrays in place (avoid `.splice()`, `.push()` on state). Always use functional state updates (`setMap(prev => ...)`).
- **Canvas Rendering**: Keep 2D grid rendering inside HTML5 `<canvas>` (`MapCanvas2D`) rather than DOM grids to maintain performance on large floor plans.
- **Keep It Simple**: Prioritize low implementation complexity and intuitive UI over CAD-level precision. Avoid introducing heavy state management libraries unless strictly necessary.

## Development Guidelines

### 1. Ownership and maintainability

The codebase must remain understandable and maintainable by the human developer.

AI agents are contributors, not owners of the architecture.

- Prefer simple, explicit implementations over clever abstractions.
- Do not introduce unnecessary dependencies, frameworks, or abstractions.
- Do not make architectural decisions without approval.
- Explain non-obvious implementation choices.
- Optimize for long-term maintainability, not implementation speed alone.
- Keep the developer informed about changes and their rationale.

### 2. File and module structure

Keep individual source files small and focused.

- Aim for fewer than 200 lines per source file.
- Treat 300 lines as a warning threshold.
- Never exceed 500 lines without explicit approval.
- Each file should have one clear responsibility.
- Split unrelated responsibilities into separate modules.
- Avoid creating excessively fragmented files containing only a few trivial lines.
- Keep related functionality together when separation would make the code harder to follow.

If a file grows too large, propose a refactoring before adding more code.

### 3. Comments and documentation

Write comments to explain intent, constraints, and non-obvious behavior.

- Do not add comments that merely restate the code.
- Explain complicated algorithms and important assumptions.
- Document public APIs, including parameters, return values, errors, and relevant side effects.
- Add examples to APIs when they clarify usage.
- Keep comments and documentation synchronized with implementation changes.
- Prefer clear naming over excessive comments.

### 4. Architecture and design decisions

The developer must retain control over architectural decisions.

Ask before:
- Introducing a new dependency.
- Changing the overall architecture.
- Creating or changing public APIs.
- Changing data formats or serialization schemas.
- Introducing new design patterns or abstractions.
- Making decisions that significantly affect future extensibility.
- Removing existing functionality.
- Making trade-offs that materially affect performance or compatibility.

When a decision is required:
1. Explain the problem.
2. Present reasonable alternatives.
3. Describe the trade-offs.
4. Recommend one option and explain why.
5. Wait for approval before proceeding.

Do not silently choose an option simply because it is convenient.

### 5. Implementation workflow

For each task:

1. Inspect the existing codebase and relevant documentation.
2. Explain your understanding of the task.
3. Identify affected files and proposed changes.
4. Identify uncertainties and decisions requiring approval.
5. Ask the developer before making significant decisions.
6. Implement in small, understandable increments.
7. Run relevant tests and checks.
8. Summarize changes, design decisions, and remaining issues.

Do not implement unrelated improvements or refactor unrelated code without approval.

### 6. Code quality

- Follow the existing project conventions.
- Use meaningful names.
- Avoid unnecessary duplication.
- Handle errors explicitly.
- Avoid unexplained magic numbers.
- Keep functions focused and reasonably short.
- Do not suppress warnings or errors without understanding their cause.
- Do not leave placeholder implementations or TODOs without explaining them.

### 7. Testing

- Add tests for non-trivial functionality.
- Test important edge cases.
- Do not claim tests passed unless they were actually executed.
- Report tests that could not be run and explain why.

### 8. Communication

- Explain what you are about to change before substantial implementation.
- Ask questions when requirements are ambiguous.
- Never invent requirements or assume user preferences.
- Distinguish confirmed requirements from assumptions.
- Do not overwhelm the developer with unnecessary implementation details, but explain important decisions.
- At the end of each task, provide a concise summary of modified files, behavior changes, tests, and outstanding concerns.

### 9. Agent independence

The repository must contain sufficient documentation for a different agent or developer to continue working.

- Do not rely on conversation history as the only source of project knowledge.
- Update relevant documentation when architecture or APIs change.
- Keep setup instructions and development commands current.
- Record important architectural decisions in the repository.
- Ensure that another agent can understand the current state without access to the previous agent's conversation.

## 10. Documenting

You should take note of the architecture and your important decisions when it seems needed.

- Documents written for agents are stored in `.agents/` directory.
- Put notes for important decision in `.agents/decisions/`.
- Put notes for architecture and core specifications (e.g., grid scale, coordinate conventions) in `.agents/architecture/`.
- When you need to create other type of notees, please ask the human developer where the note should beside.
