# Grid Cell Scale (`1 cell = 0.25m`)

Each grid cell represents a `0.25m × 0.25m` square in real-world scale (`4 cells = 1.0m`).

## Where This Scale Applies
- **2D Editor (`src/components/map/mapRenderer.ts`)**:
  - Major grid lines are drawn every 4 cells (`1.0m` intervals).
  - Selection and rectangle preview labels compute dimensions as `w * 0.25m x h * 0.25m`.
- **3D Preview (`src/app/preview/page.tsx`)**:
  - Tiles are positioned at `0.25` world-unit spacing (`WALL_TILE_SIZE = [0.25, 3, 0.25]`, `FLOOR_TILE_SIZE = [0.25, 0.1, 0.25]`).
- **Map Size Limits (`src/lib/map.ts`)**:
  - `MAX_MAP_SIZE = 512` corresponds to a maximum footprint of `128m × 128m`.

## Authoring Reference
When creating sample maps, rooms, or prop footprints, use `4 cells = 1.0m`:
- Standard doorway: `1.0m–1.25m` (`4–5` cells)
- School corridor width: `2.5m–3.0m` (`10–12` cells)
- Restroom stall: `1.0m–1.25m × 1.5m` (`4–5 × 6` cells)
- Standard classroom: `8.0m–8.5m × 7.0m` (`32–34 × 28` cells)
