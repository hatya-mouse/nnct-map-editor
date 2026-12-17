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
    tiles: TileType[];
    tileColors: (string | null)[];
    props: MapProp[];
    rooms: RoomData[];
}

export interface MapData {
    w: number;
    h: number;
    floors: FloorData[];
}

export const MIN_MAP_SIZE = 1;
export const MAX_MAP_SIZE = 1024;
export const DEFAULT_TILE_COLOR = "#ffffff";

const clampMapDimension = (value: number): number =>
    Math.min(MAX_MAP_SIZE, Math.max(MIN_MAP_SIZE, Math.trunc(value)));

function resolveTileColor(tile: TileType, color?: string | null): string | null {
    if (tile === TileType.Empty) return null;
    return color ?? DEFAULT_TILE_COLOR;
}

function resizeFloorData(
    floor: FloorData,
    oldW: number,
    oldH: number,
    nextW: number,
    nextH: number,
): FloorData {
    const nextTiles = Array<TileType>(nextW * nextH).fill(TileType.Empty);
    const nextTileColors = Array<string | null>(nextW * nextH).fill(null);
    const copyW = Math.min(oldW, nextW);
    const copyH = Math.min(oldH, nextH);

    for (let y = 0; y < copyH; y++) {
        for (let x = 0; x < copyW; x++) {
            const oldIdx = y * oldW + x;
            const nextIdx = y * nextW + x;
            nextTiles[nextIdx] = floor.tiles[oldIdx] ?? TileType.Empty;
            nextTileColors[nextIdx] = floor.tileColors[oldIdx] ?? null;
        }
    }

    const shrank = nextW < oldW || nextH < oldH;
    if (!shrank) {
        return { ...floor, tiles: nextTiles, tileColors: nextTileColors };
    }

    const nextProps = floor.props.filter(
        (prop) => prop.x >= 0 && prop.x < nextW && prop.y >= 0 && prop.y < nextH,
    );
    const nextRooms = floor.rooms.flatMap((room) => {
        const x1 = Math.max(0, room.x);
        const y1 = Math.max(0, room.y);
        const x2 = Math.min(nextW, room.x + room.w);
        const y2 = Math.min(nextH, room.y + room.h);
        if (x2 <= x1 || y2 <= y1) return [];
        return [{ ...room, x: x1, y: y1, w: x2 - x1, h: y2 - y1 }];
    });

    return {
        ...floor,
        tiles: nextTiles,
        tileColors: nextTileColors,
        props: nextProps,
        rooms: nextRooms,
    };
}

/// Resizes the map and all of its floors anchored at (0, 0), filling new cells with
/// TileType.Empty and removing or clipping tiles, props, and rooms outside the new bounds.
export function resizeMap(map: MapData, nextW: number, nextH: number): MapData {
    if (!Number.isFinite(nextW) || !Number.isFinite(nextH)) return map;

    const w = clampMapDimension(nextW);
    const h = clampMapDimension(nextH);
    if (w === map.w && h === map.h) return map;

    return {
        ...map,
        w,
        h,
        floors: map.floors.map((floor) => resizeFloorData(floor, map.w, map.h, w, h)),
    };
}

/// Ensures a floor with the given level exists in the map, adding an empty floor
/// sized map.w x map.h if missing and keeping floors sorted ascending by level.
export function ensureFloor(map: MapData, level: number): MapData {
    if (!Number.isInteger(level)) return map;
    if (map.floors.some((f) => f.level === level)) return map;

    const nextFloor: FloorData = {
        level,
        tiles: Array<TileType>(map.w * map.h).fill(TileType.Empty),
        tileColors: Array<string | null>(map.w * map.h).fill(null),
        props: [],
        rooms: [],
    };
    const floors = [...map.floors, nextFloor].sort((a, b) => a.level - b.level);
    return { ...map, floors };
}

function updateFloor(
    map: MapData,
    level: number,
    updater: (floor: FloorData) => FloorData,
): MapData {
    const target = map.floors.find((f) => f.level === level);
    if (!target) return map;

    const nextFloor = updater(target);
    if (nextFloor === target) return map;

    return {
        ...map,
        floors: map.floors.map((f) => (f.level === level ? nextFloor : f)),
    };
}

/// Sets the tile and its color at the specified coordinates on the given floor level.
/// Empty tiles always clear the color to null; Floor/Wall default to DEFAULT_TILE_COLOR.
export function setTile(
    map: MapData,
    level: number,
    x: number,
    y: number,
    tile: TileType,
    color?: string | null,
): MapData {
    if (x < 0 || x >= map.w || y < 0 || y >= map.h) return map;
    const nextColor = resolveTileColor(tile, color);

    return updateFloor(map, level, (floor) => {
        const idx = y * map.w + x;
        if (floor.tiles[idx] === tile && floor.tileColors[idx] === nextColor) return floor;

        const nextTiles = [...floor.tiles];
        const nextTileColors = [...floor.tileColors];
        nextTiles[idx] = tile;
        nextTileColors[idx] = nextColor;
        return { ...floor, tiles: nextTiles, tileColors: nextTileColors };
    });
}

/// Sets all tiles and their colors within the inclusive rectangle [x1..x2] x [y1..y2] on the given floor level.
/// Empty tiles always clear the color to null; Floor/Wall default to DEFAULT_TILE_COLOR.
export function setTileRect(
    map: MapData,
    level: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    tile: TileType,
    color?: string | null,
): MapData {
    const minX = Math.max(0, Math.min(x1, x2));
    const maxX = Math.min(map.w - 1, Math.max(x1, x2));
    const minY = Math.max(0, Math.min(y1, y2));
    const maxY = Math.min(map.h - 1, Math.max(y1, y2));
    if (minX > maxX || minY > maxY) return map;
    const nextColor = resolveTileColor(tile, color);

    return updateFloor(map, level, (floor) => {
        let changed = false;
        const nextTiles = [...floor.tiles];
        const nextTileColors = [...floor.tileColors];
        for (let y = minY; y <= maxY; y++) {
            for (let x = minX; x <= maxX; x++) {
                const idx = y * map.w + x;
                if (nextTiles[idx] !== tile || nextTileColors[idx] !== nextColor) {
                    nextTiles[idx] = tile;
                    nextTileColors[idx] = nextColor;
                    changed = true;
                }
            }
        }

        return changed ? { ...floor, tiles: nextTiles, tileColors: nextTileColors } : floor;
    });
}

export function addRoom(map: MapData, level: number, x1: number, y1: number, x2: number, y2: number, name: string): MapData {
    return updateFloor(map, level, (floor) => {
        const minX = Math.max(0, Math.min(x1, x2));
        const maxX = Math.min(map.w - 1, Math.max(x1, x2));
        const minY = Math.max(0, Math.min(y1, y2));
        const maxY = Math.min(map.h - 1, Math.max(y1, y2));
        if (minX > maxX || minY > maxY) return floor;

        const newRoom: RoomData = {
            id: crypto.randomUUID(),
            name,
            x: minX,
            y: minY,
            w: maxX - minX + 1,
            h: maxY - minY + 1,
        };
        return { ...floor, rooms: [...floor.rooms, newRoom] };
    });
}

export function renameRoom(map: MapData, level: number, roomId: string, newName: string): MapData {
    return updateFloor(map, level, (floor) => {
        const roomIndex = floor.rooms.findIndex((room) => room.id === roomId);
        // If the room is not found, return the original floor
        if (roomIndex === -1) return floor;

        // Change the name of the room at the found index
        const nextRooms = [...floor.rooms];
        nextRooms[roomIndex] = { ...nextRooms[roomIndex], name: newName };
        return { ...floor, rooms: nextRooms };
    });
}

export function removeRoom(map: MapData, level: number, roomId: string): MapData {
    return updateFloor(map, level, (floor) => {
        const otherRooms = floor.rooms.filter((room) => room.id !== roomId);
        // If no rooms were removed, return the original floor
        if (otherRooms.length === floor.rooms.length) return floor;

        return { ...floor, rooms: otherRooms };
    });
}
