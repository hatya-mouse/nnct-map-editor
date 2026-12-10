# Shared Map Dimensions on `MapData`

## Decision
Store grid width (`w`) and height (`h`) on `MapData` rather than per-floor on `FloorData`.

## Rationale
- All floors in a building share the same grid dimensions so cross-floor features (such as stairs) align cleanly.
- Removing `w` and `h` from `FloorData` avoids redundant or divergent dimensions in exported JSON (`map.json`).

## Consequences
- `MapData` owns `{ w, h, floors }` and `FloorData` owns `{ level, tiles, props, rooms }`.
- `resizeMap`, `setTile`, and `setTileRect` in `src/lib/map.ts` operate on `MapData` directly (`resizeMap` resizes all floors anchored at `(0, 0)`).
