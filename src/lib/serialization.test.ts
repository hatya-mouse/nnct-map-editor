import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_MAP_SIZE, type MapData, TileType } from "./map";
import { loadMapFromJson, parseMapJson } from "./serialization";

describe("parseMapJson", () => {
    it("parses valid MapData JSON and sorts floors ascending by level", () => {
        const input: MapData = {
            w: 3,
            h: 2,
            floors: [
                {
                    level: 1,
                    tiles: [0, 1, 2, 0, 1, 2],
                    tileColors: [null, "#ffffff", "#3f3f46", null, "#d4d4d8", "#ffffff"],
                    props: [{ id: "p1", assetId: "stairs", x: 1, y: 1, rotation: 2 }],
                    rooms: [{ id: "r1", name: "2F Room", x: 0, y: 0, w: 2, h: 2 }],
                },
                {
                    level: 0,
                    tiles: [1, 1, 1, 1, 1, 1],
                    tileColors: ["#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff", "#ffffff"],
                    props: [],
                    rooms: [],
                },
            ],
        };

        const parsed = parseMapJson(JSON.stringify(input));
        assert.equal(parsed.w, 3);
        assert.equal(parsed.h, 2);
        assert.deepEqual(
            parsed.floors.map((f) => f.level),
            [0, 1],
        );
        assert.deepEqual(parsed.floors[1].tileColors, input.floors[0].tileColors);
        assert.deepEqual(parsed.floors[1].props, input.floors[0].props);
        assert.deepEqual(parsed.floors[1].rooms, input.floors[0].rooms);
    });

    it("rejects malformed JSON and invalid root structures", () => {
        assert.throws(() => parseMapJson("{not json"), /Invalid JSON/);
        assert.throws(() => parseMapJson("[]"), /root must be an object/);
        assert.throws(() => parseMapJson(JSON.stringify({ w: 4, h: 4, floors: [] })), /at least one floor/);
    });

    it("rejects invalid dimensions, duplicate levels, and mismatched tile arrays", () => {
        assert.throws(
            () => parseMapJson(JSON.stringify({ w: 0, h: 4, floors: [{ level: 0, tiles: [], props: [], rooms: [] }] })),
            /Invalid map width/,
        );
        assert.throws(
            () =>
                parseMapJson(
                    JSON.stringify({
                        w: MAX_MAP_SIZE + 1,
                        h: 4,
                        floors: [{ level: 0, tiles: [], props: [], rooms: [] }],
                    }),
                ),
            /Invalid map width/,
        );
        assert.throws(
            () =>
                parseMapJson(
                    JSON.stringify({
                        w: 2,
                        h: 2,
                        floors: [{ level: 0, tiles: [0, 1, 2], props: [], rooms: [] }],
                    }),
                ),
            /Invalid tiles array length/,
        );
        assert.throws(
            () =>
                parseMapJson(
                    JSON.stringify({
                        w: 2,
                        h: 2,
                        floors: [{ level: 0, tiles: [0, 1, 2, 99], tileColors: [null, "#ffffff", "#ffffff", null], props: [], rooms: [] }],
                    }),
                ),
            /Invalid tile value/,
        );
        assert.throws(
            () =>
                parseMapJson(
                    JSON.stringify({
                        w: 2,
                        h: 2,
                        floors: [{ level: 0, tiles: [0, 1, 2, 0], tileColors: [null, "#ffffff"], props: [], rooms: [] }],
                    }),
                ),
            /Invalid tileColors array length/,
        );
        assert.throws(
            () =>
                parseMapJson(
                    JSON.stringify({
                        w: 2,
                        h: 2,
                        floors: [{ level: 0, tiles: [0, 1, 2, 0], tileColors: [null, "red", "#ffffff", null], props: [], rooms: [] }],
                    }),
                ),
            /Invalid tileColor value/,
        );
        assert.throws(
            () =>
                parseMapJson(
                    JSON.stringify({
                        w: 2,
                        h: 2,
                        floors: [
                            { level: 0, tiles: [0, 0, 0, 0], tileColors: [null, null, null, null], props: [], rooms: [] },
                            { level: 0, tiles: [1, 1, 1, 1], tileColors: ["#ffffff", "#ffffff", "#ffffff", "#ffffff"], props: [], rooms: [] },
                        ],
                    }),
                ),
            /Duplicate floor level: 0/,
        );
    });

    it("rejects out-of-bounds props, invalid rotations, and invalid rooms", () => {
        assert.throws(
            () =>
                parseMapJson(
                    JSON.stringify({
                        w: 2,
                        h: 2,
                        floors: [
                            {
                                level: 0,
                                tiles: [0, 0, 0, 0],
                                tileColors: [null, null, null, null],
                                props: [{ id: "p1", assetId: "door", x: 2, y: 0, rotation: 0 }],
                                rooms: [],
                            },
                        ],
                    }),
                ),
            /Prop coordinates out of bounds/,
        );
        assert.throws(
            () =>
                parseMapJson(
                    JSON.stringify({
                        w: 2,
                        h: 2,
                        floors: [
                            {
                                level: 0,
                                tiles: [0, 0, 0, 0],
                                tileColors: [null, null, null, null],
                                props: [{ id: "p1", assetId: "door", x: 0, y: 0, rotation: 4 }],
                                rooms: [],
                            },
                        ],
                    }),
                ),
            /Invalid prop rotation/,
        );
        assert.throws(
            () =>
                parseMapJson(
                    JSON.stringify({
                        w: 2,
                        h: 2,
                        floors: [
                            {
                                level: 0,
                                tiles: [0, 0, 0, 0],
                                tileColors: [null, null, null, null],
                                props: [],
                                rooms: [{ id: "r1", name: "Room", x: 1, y: 0, w: 2, h: 1 }],
                            },
                        ],
                    }),
                ),
            /Room bounds invalid/,
        );
    });
});

describe("loadMapFromJson", () => {
    it("reads and parses a File containing valid MapData JSON", async () => {
        const expected: MapData = {
            w: 2,
            h: 2,
            floors: [
                {
                    level: 0,
                    tiles: [TileType.Floor, TileType.Wall, TileType.Empty, TileType.Floor],
                    tileColors: ["#ffffff", "#3f3f46", null, "#d4d4d8"],
                    props: [],
                    rooms: [],
                },
            ],
        };
        const file = new File([JSON.stringify(expected)], "map.json", {
            type: "application/json",
        });

        const loaded = await loadMapFromJson(file);
        assert.deepEqual(loaded, expected);
    });
});
