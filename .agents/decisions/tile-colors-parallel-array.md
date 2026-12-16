# Parallel `tileColors` Array on `FloorData`

## Decision
Store per-cell colors in a parallel flat array `tileColors: (string | null)[]` (length `w * h`) on `FloorData`, using `"#RRGGBB"` hex strings for painted cells and `null` for `TileType.Empty` or unset cells.

## Rationale
- Keeps `tiles: TileType[]` strictly limited to structural primitives (`Empty`, `Floor`, `Wall`).
- Stores actual color values directly in the data model so the 3D WebGL viewer does not depend on an external palette lookup table, and saved maps remain unaffected if editor UI preset palettes change later.
- Much lighter in JSON size and memory than storing an object `{ type, color }` per cell.
- Visual consistency is enforced in the editor UI via curated preset palettes rather than palette-index indirection in the schema.
- One cell represents a single solid color (no per-face wall coloring).

## Consequences
- `FloorData` owns `{ level, tiles, tileColors, props, rooms }`.
- `resizeMap`, `ensureFloor`, `setTile`, and `setTileRect` in `src/lib/map.ts` keep `tiles` and `tileColors` synchronized (`TileType.Empty` always clears color to `null`; `Floor` and `Wall` default to `DEFAULT_TILE_COLOR = "#ffffff"` when no color is specified).
- `parseMapJson` in `src/lib/serialization.ts` strictly validates `tileColors` length (`w * h`) and `#RRGGBB` format (no backward compatibility with pre-`tileColors` JSON).
