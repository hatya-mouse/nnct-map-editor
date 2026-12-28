import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type MapData, TileType } from "./map";
import { clipSelectionRect, copyTileRect, createSelectionRect, cutTileRect, pasteTileRect } from "./selection";

function createTestMap(): MapData {
    return {
        w: 4,
        h: 4,
        floors: [
            {
                level: 0,
                tiles: [
                    TileType.Floor, TileType.Wall, TileType.Empty, TileType.Empty,
                    TileType.Wall, TileType.Floor, TileType.Empty, TileType.Empty,
                    TileType.Empty, TileType.Empty, TileType.Floor, TileType.Floor,
                    TileType.Empty, TileType.Empty, TileType.Floor, TileType.Wall,
                ],
                tileColors: [
                    "#111111", "#222222", null, null,
                    "#333333", "#444444", null, null,
                    null, null, "#aaaaaa", "#bbbbbb",
                    null, null, "#cccccc", "#dddddd",
                ],
                props: [],
                rooms: [],
            },
            {
                level: 1,
                tiles: Array(16).fill(TileType.Empty),
                tileColors: Array(16).fill(null),
                props: [],
                rooms: [],
            },
        ],
    };
}

describe("createSelectionRect and clipSelectionRect", () => {
    it("normalizes coordinates regardless of drag direction and clips to map bounds", () => {
        assert.deepEqual(createSelectionRect(3, 4, 1, 2, 10, 10), {
            x: 1,
            y: 2,
            w: 3,
            h: 3,
        });
        assert.deepEqual(createSelectionRect(2, 2, 2, 2, 10, 10), {
            x: 2,
            y: 2,
            w: 1,
            h: 1,
        });
        assert.deepEqual(createSelectionRect(-2, -1, 1, 2, 4, 4), {
            x: 0,
            y: 0,
            w: 2,
            h: 3,
        });
        assert.equal(createSelectionRect(5, 5, 8, 8, 4, 4), null);
    });

    it("clips or clears selection when resizing the map", () => {
        const sel = { x: 2, y: 1, w: 4, h: 3 };

        assert.equal(clipSelectionRect(null, 10, 10), null);
        assert.equal(clipSelectionRect(sel, 10, 10), sel);
        assert.equal(clipSelectionRect(sel, Number.NaN, 10), sel);
        assert.deepEqual(clipSelectionRect(sel, 4, 3), {
            x: 2,
            y: 1,
            w: 2,
            h: 2,
        });
        assert.equal(clipSelectionRect(sel, 2, 3), null);
    });
});

describe("copyTileRect, cutTileRect, and pasteTileRect", () => {
    it("copies tiles and colors from a selection without mutating the map", () => {
        const map = createTestMap();
        const clipboard = copyTileRect(map, 0, { x: 0, y: 0, w: 2, h: 2 });

        assert.deepEqual(clipboard, {
            w: 2,
            h: 2,
            tiles: [TileType.Floor, TileType.Wall, TileType.Wall, TileType.Floor],
            tileColors: ["#111111", "#222222", "#333333", "#444444"],
        });
        assert.equal(copyTileRect(map, 99, { x: 0, y: 0, w: 2, h: 2 }), null);
        assert.equal(copyTileRect(map, 0, { x: 10, y: 10, w: 2, h: 2 }), null);
    });

    it("cuts tiles by returning a clipboard and clearing source cells to Empty", () => {
        const map = createTestMap();
        const { map: nextMap, clipboard } = cutTileRect(map, 0, { x: 0, y: 0, w: 2, h: 2 });

        assert.deepEqual(clipboard, {
            w: 2,
            h: 2,
            tiles: [TileType.Floor, TileType.Wall, TileType.Wall, TileType.Floor],
            tileColors: ["#111111", "#222222", "#333333", "#444444"],
        });
        assert.equal(nextMap.floors[0].tiles[0], TileType.Empty);
        assert.equal(nextMap.floors[0].tiles[1], TileType.Empty);
        assert.equal(nextMap.floors[0].tiles[4], TileType.Empty);
        assert.equal(nextMap.floors[0].tiles[5], TileType.Empty);
        assert.equal(nextMap.floors[0].tileColors[0], null);
        assert.equal(nextMap.floors[0].tiles[10], TileType.Floor);
        assert.equal(nextMap.floors[1], map.floors[1]);
        // Original map remains unmutated
        assert.equal(map.floors[0].tiles[0], TileType.Floor);
    });

    it("pastes across floors, overwrites with Empty tiles, and clips at map bounds", () => {
        const map = createTestMap();
        const clipboard = copyTileRect(map, 0, { x: 1, y: 0, w: 2, h: 2 });
        assert.ok(clipboard);

        // Paste onto floor 1 at (3, 3) so right and bottom clip to 1x1
        const clippedPaste = pasteTileRect(map, 1, 3, 3, clipboard);
        assert.equal(clippedPaste.floors[0], map.floors[0]);
        assert.equal(clippedPaste.floors[1].tiles[3 * 4 + 3], TileType.Wall);
        assert.equal(clippedPaste.floors[1].tileColors[3 * 4 + 3], "#222222");

        // Paste onto floor 0 at (2, 2): clipboard contains Empty at (1, 0) and (1, 1) which overwrites existing tiles
        const overwritten = pasteTileRect(map, 0, 2, 2, clipboard);
        assert.equal(overwritten.floors[0].tiles[2 * 4 + 2], TileType.Wall);
        assert.equal(overwritten.floors[0].tileColors[2 * 4 + 2], "#222222");
        assert.equal(overwritten.floors[0].tiles[2 * 4 + 3], TileType.Empty);
        assert.equal(overwritten.floors[0].tileColors[2 * 4 + 3], null);
        assert.equal(overwritten.floors[0].tiles[3 * 4 + 2], TileType.Floor);
        assert.equal(overwritten.floors[0].tileColors[3 * 4 + 2], "#444444");
        assert.equal(overwritten.floors[0].tiles[3 * 4 + 3], TileType.Empty);
        assert.equal(overwritten.floors[0].tileColors[3 * 4 + 3], null);

        // Completely out-of-bounds or missing floor returns same map reference
        assert.equal(pasteTileRect(map, 0, 10, 10, clipboard), map);
        assert.equal(pasteTileRect(map, 99, 0, 0, clipboard), map);
    });
});
