# Editor Module Split (Selection, Canvas Renderer, Viewport Hook)

## Decision
Split map editor logic across focused modules before implementing selection copy/paste/move features so each source file stays below the 300-line warning threshold and maintains a single clear responsibility.

## Rationale
- `src/lib/map.ts` (315 lines) and `src/components/map/MapCanvas2D.tsx` (327 lines) had exceeded the 300-line warning threshold, and `src/app/page.tsx` (259 lines) was approaching it.
- Separating pure selection/clipboard data operations, 2D canvas drawing primitives, and viewport zoom/pan state keeps future selection tools (copy, paste, move) isolated and unit-testable.

## File-to-File Migration Map

### 1. `src/lib/map.ts` -> `src/lib/selection.ts`
- Moved out of `src/lib/map.ts` into `src/lib/selection.ts`:
  - `SelectionRect` interface
  - `createSelectionRect`
  - `clipSelectionRect`
- Moved corresponding unit tests out of `src/lib/map.test.ts` into `src/lib/selection.test.ts`.
- `src/lib/map.ts` retains core map data types (`TileType`, `Direction`, `MapProp`, `RoomData`, `FloorData`, `MapData`), dimension constants, and structural map/floor/tile/room mutations (`resizeMap`, `ensureFloor`, `setTile`, `setTileRect`, `addRoom`, `renameRoom`, `removeRoom`).
- Future selection/clipboard pure helpers (copy, paste, move) belong in `src/lib/selection.ts`.

### 2. `src/components/map/MapCanvas2D.tsx` -> `src/components/map/mapRenderer.ts`
- Moved out of `src/components/map/MapCanvas2D.tsx` into `src/components/map/mapRenderer.ts`:
  - `EMPTY_COLOR` constant
  - `ROOM_STYLES` constant
  - `drawRoom` and room-list dispatch (`drawRooms`)
  - Grid rendering loop -> `drawGrid`
  - Rect/room fill preview rendering -> `drawRectFillPreview`
  - Rect/selection outline and dimension label rendering -> `drawRectOutline`
- `drawTiles` remains in `src/components/map/mapRenderer.ts` (available as both named and default export).
- `src/components/map/MapCanvas2D.tsx` retains React component state/props, pointer event handling, and high-level rendering orchestration.

### 3. `src/app/page.tsx` -> `src/components/map/useCanvasViewport.ts`
- Moved out of `src/app/page.tsx` into `src/components/map/useCanvasViewport.ts`:
  - `cellPx` state
  - `viewportRef`, `pendingZoomRef`, `panRef`
  - `zoomTo`, `zoomOut`, `zoomIn`, `zoomReset`
  - Scroll-anchor preservation `useLayoutEffect`
  - `handleWheel`, `handlePanStart`, `handlePanMove`, `stopPanning`
- `src/app/page.tsx` retains top-level editor state (`map`, `floor`, `tool`, `drawMode`, `selection`, `selectedRoom`, `selectedColor`, `sidebarShown`, `showRooms`), file I/O, and keyboard shortcuts.

## Consequences
- Dependency direction remains acyclic: `src/lib/selection.ts` -> `src/lib/map.ts`; `src/components/map/MapCanvas2D.tsx` -> `src/components/map/mapRenderer.ts` and `src/lib/selection.ts`; `src/app/page.tsx` -> `src/components/map/useCanvasViewport.ts`, `src/components/map/MapCanvas2D.tsx`, `src/lib/map.ts`, and `src/lib/selection.ts`.
- All moved files are now under 260 lines each.
