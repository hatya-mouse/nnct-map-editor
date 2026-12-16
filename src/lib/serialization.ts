import {
    type FloorData,
    type MapData,
    type MapProp,
    type RoomData,
    MAX_MAP_SIZE,
    MIN_MAP_SIZE,
    TileType,
} from "@/lib/map";

const VALID_TILES = new Set<number>(Object.values(TileType));
const VALID_DIRECTIONS = new Set<number>([0, 1, 2, 3]);
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateDimension(value: unknown, name: string): number {
    if (
        typeof value !== "number" ||
        !Number.isInteger(value) ||
        value < MIN_MAP_SIZE ||
        value > MAX_MAP_SIZE
    ) {
        throw new Error(
            `Invalid map ${name}: expected an integer between ${MIN_MAP_SIZE} and ${MAX_MAP_SIZE}.`,
        );
    }
    return value;
}

function parseProp(
    raw: unknown,
    mapW: number,
    mapH: number,
    level: number,
    index: number,
): MapProp {
    if (!isRecord(raw)) {
        throw new Error(`Invalid prop at floor ${level}, index ${index}.`);
    }
    const { id, assetId, x, y, rotation } = raw;
    if (typeof id !== "string" || typeof assetId !== "string") {
        throw new Error(`Invalid prop id/assetId at floor ${level}, index ${index}.`);
    }
    if (
        typeof x !== "number" ||
        typeof y !== "number" ||
        !Number.isInteger(x) ||
        !Number.isInteger(y) ||
        x < 0 ||
        x >= mapW ||
        y < 0 ||
        y >= mapH
    ) {
        throw new Error(`Prop coordinates out of bounds at floor ${level}, index ${index}.`);
    }
    if (typeof rotation !== "number" || !VALID_DIRECTIONS.has(rotation)) {
        throw new Error(`Invalid prop rotation at floor ${level}, index ${index}.`);
    }
    return {
        id,
        assetId,
        x,
        y,
        rotation: rotation as MapProp["rotation"],
    };
}

function parseRoom(
    raw: unknown,
    mapW: number,
    mapH: number,
    level: number,
    index: number,
): RoomData {
    if (!isRecord(raw)) {
        throw new Error(`Invalid room at floor ${level}, index ${index}.`);
    }
    const { id, name, x, y, w, h } = raw;
    if (typeof id !== "string" || typeof name !== "string") {
        throw new Error(`Invalid room id/name at floor ${level}, index ${index}.`);
    }
    if (
        typeof x !== "number" ||
        typeof y !== "number" ||
        typeof w !== "number" ||
        typeof h !== "number" ||
        !Number.isInteger(x) ||
        !Number.isInteger(y) ||
        !Number.isInteger(w) ||
        !Number.isInteger(h) ||
        w <= 0 ||
        h <= 0 ||
        x < 0 ||
        y < 0 ||
        x + w > mapW ||
        y + h > mapH
    ) {
        throw new Error(`Room bounds invalid at floor ${level}, index ${index}.`);
    }
    return { id, name, x, y, w, h };
}

function parseFloor(raw: unknown, mapW: number, mapH: number, index: number): FloorData {
    if (!isRecord(raw)) {
        throw new Error(`Invalid floor object at index ${index}.`);
    }
    const { level, tiles, tileColors, props, rooms } = raw;
    if (typeof level !== "number" || !Number.isInteger(level)) {
        throw new Error(`Invalid floor level at index ${index}.`);
    }
    if (!Array.isArray(tiles) || tiles.length !== mapW * mapH) {
        throw new Error(
            `Invalid tiles array length on floor ${level}: expected ${mapW * mapH}.`,
        );
    }
    const parsedTiles: TileType[] = tiles.map((tile, tileIdx) => {
        if (typeof tile !== "number" || !VALID_TILES.has(tile)) {
            throw new Error(`Invalid tile value on floor ${level} at index ${tileIdx}.`);
        }
        return tile as TileType;
    });

    if (!Array.isArray(tileColors) || tileColors.length !== mapW * mapH) {
        throw new Error(
            `Invalid tileColors array length on floor ${level}: expected ${mapW * mapH}.`,
        );
    }
    const parsedTileColors: (string | null)[] = tileColors.map((color, colorIdx) => {
        if (color === null) return null;
        if (typeof color !== "string" || !HEX_COLOR_PATTERN.test(color)) {
            throw new Error(`Invalid tileColor value on floor ${level} at index ${colorIdx}.`);
        }
        return color;
    });

    if (!Array.isArray(props) || !Array.isArray(rooms)) {
        throw new Error(`Floor ${level} must include props and rooms arrays.`);
    }

    return {
        level,
        tiles: parsedTiles,
        tileColors: parsedTileColors,
        props: props.map((prop, propIdx) => parseProp(prop, mapW, mapH, level, propIdx)),
        rooms: rooms.map((room, roomIdx) => parseRoom(room, mapW, mapH, level, roomIdx)),
    };
}

/// Parses and strictly validates a JSON string into a MapData object.
/// Throws an Error if the JSON is malformed or does not satisfy the MapData schema.
export function parseMapJson(json: string): MapData {
    let parsed: unknown;
    try {
        parsed = JSON.parse(json);
    } catch {
        throw new Error("Invalid JSON format.");
    }

    if (!isRecord(parsed)) {
        throw new Error("Map JSON root must be an object.");
    }

    const w = validateDimension(parsed.w, "width");
    const h = validateDimension(parsed.h, "height");

    if (!Array.isArray(parsed.floors) || parsed.floors.length === 0) {
        throw new Error("Map JSON must contain at least one floor.");
    }

    const floors = parsed.floors.map((rawFloor, idx) => parseFloor(rawFloor, w, h, idx));
    const seenLevels = new Set<number>();
    for (const floor of floors) {
        if (seenLevels.has(floor.level)) {
            throw new Error(`Duplicate floor level: ${floor.level}.`);
        }
        seenLevels.add(floor.level);
    }

    floors.sort((a, b) => a.level - b.level);
    return { w, h, floors };
}

/// Triggers a browser download of the given MapData as map.json.
export function saveMapToJson(map: MapData) {
    const json = JSON.stringify(map, null);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "map.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/// Reads and validates a MapData JSON File selected by the user.
/// Rejects with an Error if reading or validation fails.
export async function loadMapFromJson(file: File): Promise<MapData> {
    const text = await file.text();
    return parseMapJson(text);
}
