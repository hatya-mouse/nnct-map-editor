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
export function setTile(floor: FloorData, x: number, z: number, tile: TileType): FloorData {
    if (x < 0 || x >= floor.w || z < 0 || z >= floor.h) return floor;
    const idx = z * floor.w + x;
    if (floor.tiles[idx] === tile) return floor;

    const nextTiles = [...floor.tiles];
    nextTiles[idx] = tile;
    return { ...floor, tiles: nextTiles };
}
