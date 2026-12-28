# Grid Cell Scale (`1 cell = 0.25m`)

## Decision
Treat each grid cell as a `0.25m × 0.25m` square in real-world scale (`4 cells = 1.0m`).

## Rationale
- `0.25m` (25cm) resolution is fine enough to express realistic wall thickness, doorways (`1.0m–1.25m` = 4–5 cells), restroom stalls (`1.0m–1.25m × 1.5m` = 4–5 × 6 cells), and corridors (`2.5m` = 10 cells) without CAD-level complexity.
- Aligns cleanly with the 2D canvas major grid lines drawn every 4 cells (`1.0m` intervals).
- Keeps full building floor plans well within `MAX_MAP_SIZE = 512` (`128m × 128m` maximum footprint).

## Consequences
- 2D editor dimension overlays (`src/components/map/mapRenderer.ts`) display sizes as `w * 0.25m x h * 0.25m`, and major grid lines appear every 4 cells (`1m`).
- 3D preview (`src/app/preview/page.tsx`) places tiles at `0.25` world-unit spacing (`WALL_TILE_SIZE = [0.25, 3, 0.25]`, `FLOOR_TILE_SIZE = [0.25, 0.1, 0.25]`).
- Sample maps, room dimensions, and future prop/furniture footprints must be authored assuming `4 cells = 1m` (e.g., standard school classrooms ~`8m × 7m` = `32 × 28` cells).
