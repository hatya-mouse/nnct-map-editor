import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
    MAX_MAP_SIZE,
    MIN_MAP_SIZE,
    type MapData,
    TileType,
    ensureFloor,
    resizeMap,
    setTile,
    setTileRect,
} from "./map";

function createTestMap(w: number, h: number, levels: number[] = [1]): MapData {
    return {
        w,
        h,
        floors: levels.map((level, floorIdx) => ({
            level,
            tiles: Array.from({ length: w * h }, (_, idx) =>
                (idx + floorIdx) % 2 === 0 ? TileType.Floor : TileType.Wall,
            ),
            props: [],
            rooms: [],
        })),
    };
}

describe("resizeMap", () => {
    it("expands all floors while preserving existing tiles at (0, 0) and filling new cells with Empty", () => {
        const map = createTestMap(2, 2, [1, 2]);
        const resized = resizeMap(map, 4, 3);

        assert.equal(resized.w, 4);
        assert.equal(resized.h, 3);
        assert.equal(resized.floors.length, 2);

        for (let i = 0; i < resized.floors.length; i++) {
            const orig = map.floors[i];
            const next = resized.floors[i];
            assert.equal(next.tiles.length, 12);
            assert.deepEqual(next.tiles.slice(0, 4), [
                orig.tiles[0],
                orig.tiles[1],
                TileType.Empty,
                TileType.Empty,
            ]);
            assert.deepEqual(next.tiles.slice(4, 8), [
                orig.tiles[2],
                orig.tiles[3],
                TileType.Empty,
                TileType.Empty,
            ]);
            assert.deepEqual(next.tiles.slice(8, 12), [
                TileType.Empty,
                TileType.Empty,
                TileType.Empty,
                TileType.Empty,
            ]);
        }
    });

    it("shrinks tiles and removes or clips out-of-bounds props and rooms across all floors", () => {
        const base = createTestMap(4, 4, [1, 2]);
        const map: MapData = {
            ...base,
            floors: [
                {
                    ...base.floors[0],
                    props: [
                        { id: "p-inside", assetId: "door", x: 1, y: 1, rotation: 0 },
                        { id: "p-edge-out", assetId: "door", x: 2, y: 1, rotation: 1 },
                        { id: "p-below-out", assetId: "window", x: 0, y: 3, rotation: 2 },
                    ],
                    rooms: [
                        { id: "r-clipped", name: "Classroom", x: 1, y: 1, w: 3, h: 3 },
                        { id: "r-outside", name: "Hallway", x: 2, y: 0, w: 2, h: 2 },
                    ],
                },
                {
                    ...base.floors[1],
                    props: [{ id: "p2-out", assetId: "stairs", x: 3, y: 2, rotation: 0 }],
                    rooms: [],
                },
            ],
        };

        const resized = resizeMap(map, 2, 3);

        assert.equal(resized.w, 2);
        assert.equal(resized.h, 3);
        assert.deepEqual(resized.floors[0].tiles, [
            base.floors[0].tiles[0], base.floors[0].tiles[1],
            base.floors[0].tiles[4], base.floors[0].tiles[5],
            base.floors[0].tiles[8], base.floors[0].tiles[9],
        ]);
        assert.deepEqual(resized.floors[0].props, [
            { id: "p-inside", assetId: "door", x: 1, y: 1, rotation: 0 },
        ]);
        assert.deepEqual(resized.floors[0].rooms, [
            { id: "r-clipped", name: "Classroom", x: 1, y: 1, w: 1, h: 2 },
        ]);
        assert.deepEqual(resized.floors[1].props, []);
    });

    it("returns the original map reference when dimensions do not change or inputs are non-finite", () => {
        const map = createTestMap(4, 4);

        assert.equal(resizeMap(map, 4, 4), map);
        assert.equal(resizeMap(map, Number.NaN, 4), map);
        assert.equal(resizeMap(map, 4, Number.POSITIVE_INFINITY), map);
    });

    it("clamps dimensions to MIN_MAP_SIZE and MAX_MAP_SIZE", () => {
        const map = createTestMap(2, 2);

        const minResized = resizeMap(map, 0, -5);
        assert.equal(minResized.w, MIN_MAP_SIZE);
        assert.equal(minResized.h, MIN_MAP_SIZE);
        assert.deepEqual(minResized.floors[0].tiles, [map.floors[0].tiles[0]]);

        const maxResized = resizeMap(map, MAX_MAP_SIZE + 100, MAX_MAP_SIZE + 5);
        assert.equal(maxResized.w, MAX_MAP_SIZE);
        assert.equal(maxResized.h, MAX_MAP_SIZE);
        assert.equal(maxResized.floors[0].tiles.length, MAX_MAP_SIZE * MAX_MAP_SIZE);
    });
});

describe("setTile and setTileRect", () => {
    it("updates only the targeted floor level using MapData bounds", () => {
        const map = createTestMap(3, 3, [1, 2]);
        const withTile = setTile(map, 2, 1, 1, TileType.Empty);

        assert.equal(withTile.floors[0], map.floors[0]);
        assert.equal(withTile.floors[1].tiles[1 * 3 + 1], TileType.Empty);
        assert.equal(setTile(withTile, 2, 3, 0, TileType.Empty), withTile);
        assert.equal(setTile(withTile, 99, 0, 0, TileType.Empty), withTile);

        const withRect = setTileRect(withTile, 1, 1, 1, 5, 5, TileType.Empty);
        assert.equal(withRect.floors[1], withTile.floors[1]);
        assert.equal(withRect.floors[0].tiles[1 * 3 + 1], TileType.Empty);
        assert.equal(withRect.floors[0].tiles[2 * 3 + 2], TileType.Empty);
        assert.equal(withRect.floors[0].tiles[0], map.floors[0].tiles[0]);
    });
});

describe("ensureFloor", () => {
    it("adds an empty floor sized map.w x map.h and keeps floors sorted ascending by level", () => {
        const map = createTestMap(3, 2, [0]);

        const withSecond = ensureFloor(map, 1);
        assert.equal(withSecond.floors.length, 2);
        assert.deepEqual(
            withSecond.floors.map((f) => f.level),
            [0, 1],
        );
        assert.deepEqual(withSecond.floors[1], {
            level: 1,
            tiles: Array(6).fill(TileType.Empty),
            props: [],
            rooms: [],
        });

        const withBasement = ensureFloor(withSecond, -1);
        assert.deepEqual(
            withBasement.floors.map((f) => f.level),
            [-1, 0, 1],
        );
        assert.equal(withBasement.floors[0].tiles.length, 6);
    });

    it("returns the original map reference when the floor already exists or level is non-integer", () => {
        const map = createTestMap(2, 2, [0]);

        assert.equal(ensureFloor(map, 0), map);
        assert.equal(ensureFloor(map, 1.5), map);
        assert.equal(ensureFloor(map, Number.NaN), map);
    });
});
