import { DEFAULT_TILE_COLOR, MAX_MAP_SIZE, MIN_MAP_SIZE, type MapData, TileType, setTileRect } from "./map";

export interface SelectionRect {
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface TileClipboard {
    w: number;
    h: number;
    tiles: TileType[];
    tileColors: (string | null)[];
}

const clampMapDimension = (value: number): number =>
    Math.min(MAX_MAP_SIZE, Math.max(MIN_MAP_SIZE, Math.trunc(value)));

/// Normalizes two inclusive cell coordinates into a SelectionRect clipped to [0..mapW-1] x [0..mapH-1].
/// Returns null if the resulting rectangle lies outside the map bounds.
export function createSelectionRect(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    mapW: number,
    mapH: number,
): SelectionRect | null {
    const minX = Math.max(0, Math.min(x1, x2));
    const maxX = Math.min(mapW - 1, Math.max(x1, x2));
    const minY = Math.max(0, Math.min(y1, y2));
    const maxY = Math.min(mapH - 1, Math.max(y1, y2));
    if (minX > maxX || minY > maxY) return null;

    return {
        x: minX,
        y: minY,
        w: maxX - minX + 1,
        h: maxY - minY + 1,
    };
}

/// Clips an existing SelectionRect to the new map dimensions, returning null if completely outside.
export function clipSelectionRect(
    selection: SelectionRect | null,
    nextW: number,
    nextH: number,
): SelectionRect | null {
    if (!selection) return null;
    if (!Number.isFinite(nextW) || !Number.isFinite(nextH)) return selection;

    const w = clampMapDimension(nextW);
    const h = clampMapDimension(nextH);
    const x1 = Math.max(0, selection.x);
    const y1 = Math.max(0, selection.y);
    const x2 = Math.min(w, selection.x + selection.w);
    const y2 = Math.min(h, selection.y + selection.h);
    if (x2 <= x1 || y2 <= y1) return null;

    if (
        x1 === selection.x &&
        y1 === selection.y &&
        x2 - x1 === selection.w &&
        y2 - y1 === selection.h
    ) {
        return selection;
    }

    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

/// Extracts tiles and tileColors within the given selection rectangle on the target floor.
/// Returns null if the floor does not exist or the selection lies outside the map bounds.
export function copyTileRect(
    map: MapData,
    level: number,
    rect: SelectionRect,
): TileClipboard | null {
    const floor = map.floors.find((f) => f.level === level);
    if (!floor) return null;

    const clipped = clipSelectionRect(rect, map.w, map.h);
    if (!clipped) return null;

    const tiles = Array<TileType>(clipped.w * clipped.h).fill(TileType.Empty);
    const tileColors = Array<string | null>(clipped.w * clipped.h).fill(null);

    for (let dy = 0; dy < clipped.h; dy++) {
        for (let dx = 0; dx < clipped.w; dx++) {
            const srcIdx = (clipped.y + dy) * map.w + (clipped.x + dx);
            const dstIdx = dy * clipped.w + dx;
            tiles[dstIdx] = floor.tiles[srcIdx] ?? TileType.Empty;
            tileColors[dstIdx] = floor.tileColors[srcIdx] ?? null;
        }
    }

    return { w: clipped.w, h: clipped.h, tiles, tileColors };
}

/// Copies tiles within the selection rectangle and clears the source cells to Empty.
export function cutTileRect(
    map: MapData,
    level: number,
    rect: SelectionRect,
): { map: MapData; clipboard: TileClipboard | null } {
    const clipboard = copyTileRect(map, level, rect);
    if (!clipboard) return { map, clipboard: null };

    const nextMap = setTileRect(
        map,
        level,
        rect.x,
        rect.y,
        rect.x + rect.w - 1,
        rect.y + rect.h - 1,
        TileType.Empty,
    );
    return { map: nextMap, clipboard };
}

/// Pastes clipboard tiles onto the target floor with top-left anchored at (originX, originY).
/// Cells outside map bounds are clipped, and Empty tiles in the clipboard overwrite existing cells.
export function pasteTileRect(
    map: MapData,
    level: number,
    originX: number,
    originY: number,
    clipboard: TileClipboard,
): MapData {
    if (clipboard.w <= 0 || clipboard.h <= 0) return map;

    const target = map.floors.find((f) => f.level === level);
    if (!target) return map;

    const startDx = Math.max(0, -originX);
    const endDx = Math.min(clipboard.w, map.w - originX);
    const startDy = Math.max(0, -originY);
    const endDy = Math.min(clipboard.h, map.h - originY);
    if (startDx >= endDx || startDy >= endDy) return map;

    let changed = false;
    const nextTiles = [...target.tiles];
    const nextTileColors = [...target.tileColors];

    for (let dy = startDy; dy < endDy; dy++) {
        for (let dx = startDx; dx < endDx; dx++) {
            const srcIdx = dy * clipboard.w + dx;
            const dstIdx = (originY + dy) * map.w + (originX + dx);
            const nextTile = clipboard.tiles[srcIdx] ?? TileType.Empty;
            const nextColor =
                nextTile === TileType.Empty
                    ? null
                    : (clipboard.tileColors[srcIdx] ?? DEFAULT_TILE_COLOR);

            if (nextTiles[dstIdx] !== nextTile || nextTileColors[dstIdx] !== nextColor) {
                nextTiles[dstIdx] = nextTile;
                nextTileColors[dstIdx] = nextColor;
                changed = true;
            }
        }
    }

    if (!changed) return map;

    const nextFloor = { ...target, tiles: nextTiles, tileColors: nextTileColors };
    return {
        ...map,
        floors: map.floors.map((f) => (f.level === level ? nextFloor : f)),
    };
}
