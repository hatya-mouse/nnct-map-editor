export const TileType = {
    Empty: 0,
    Floor: 1,
    Wall: 2,
} as const;
export type TileType = typeof TileType[keyof typeof TileType];

export type Direction = 0 | 1 | 2 | 3;

export interface MapProp {
    id: string;
    assetId: string;
    x: number;
    y: number;
    rotation: Direction;
}

export interface RoomData {
    id: string;
    name: string;
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface FloorData {
    level: number;
    w: number;
    h: number;
    tiles: TileType[];
    props: MapProp[];
    rooms: RoomData[];
}

export interface MapData {
    floors: FloorData[];
}

/// Sets the tile at the specified coordinates in the given floor data.
export function setTile(floor: FloorData, x: number, y: number, tile: TileType): FloorData {
    if (x < 0 || x >= floor.w || y < 0 || y >= floor.h) return floor;
    const idx = y * floor.w + x;
    if (floor.tiles[idx] === tile) return floor;

    const nextTiles = [...floor.tiles];
    nextTiles[idx] = tile;
    return { ...floor, tiles: nextTiles };
}

/// Sets all tiles within the inclusive rectangle [x1..x2] x [y1..y2] in the given floor data.
export function setTileRect(
    floor: FloorData,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    tile: TileType,
): FloorData {
    const minX = Math.max(0, Math.min(x1, x2));
    const maxX = Math.min(floor.w - 1, Math.max(x1, x2));
    const minY = Math.max(0, Math.min(y1, y2));
    const maxY = Math.min(floor.h - 1, Math.max(y1, y2));
    if (minX > maxX || minY > maxY) return floor;

    let changed = false;
    const nextTiles = [...floor.tiles];
    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            const idx = y * floor.w + x;
            if (nextTiles[idx] !== tile) {
                nextTiles[idx] = tile;
                changed = true;
            }
        }
    }

    return changed ? { ...floor, tiles: nextTiles } : floor;
}
