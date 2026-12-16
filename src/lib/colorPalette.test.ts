import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateColorPalette, hsvToHex, isLightHexColor } from "./colorPalette";

const HEX_PATTERN = /^#[0-9a-f]{6}$/;

function hexToHsv(hex: string): { h: number; s: number; v: number } {
    const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
    const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
    const b = Number.parseInt(hex.slice(5, 7), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    let h = 0;
    if (delta !== 0) {
        if (max === r) {
            h = 60 * (((g - b) / delta) % 6);
        } else if (max === g) {
            h = 60 * ((b - r) / delta + 2);
        } else {
            h = 60 * ((r - g) / delta + 4);
        }
    }
    if (h < 0) h += 360;

    const s = max === 0 ? 0 : delta / max;
    const v = max;
    return { h, s, v };
}

describe("hsvToHex", () => {
    it("converts primary hues, white, and black accurately", () => {
        assert.equal(hsvToHex(0, 0, 1), "#ffffff");
        assert.equal(hsvToHex(0, 0, 0), "#000000");
        assert.equal(hsvToHex(0, 1, 1), "#ff0000");
        assert.equal(hsvToHex(120, 1, 1), "#00ff00");
        assert.equal(hsvToHex(240, 1, 1), "#0000ff");
        assert.equal(hsvToHex(60, 1, 1), "#ffff00");
        assert.equal(hsvToHex(180, 1, 1), "#00ffff");
        assert.equal(hsvToHex(300, 1, 1), "#ff00ff");
    });

    it("wraps hue angles and clamps saturation/value into [0, 1]", () => {
        assert.equal(hsvToHex(-120, 1, 1), hsvToHex(240, 1, 1));
        assert.equal(hsvToHex(480, 1, 1), hsvToHex(120, 1, 1));
        assert.equal(hsvToHex(0, 2, 2), "#ff0000");
        assert.equal(hsvToHex(0, -1, -1), "#000000");
    });
});

describe("generateColorPalette", () => {
    it("generates 10 grayscale swatches and a 10x10 chromatic grid by default", () => {
        const { grayscale, grid } = generateColorPalette();

        assert.equal(grayscale.length, 10);
        assert.equal(grid.length, 10);
        for (const row of grid) {
            assert.equal(row.length, 10);
            for (const color of row) {
                assert.match(color, HEX_PATTERN);
            }
        }
        for (const color of grayscale) {
            assert.match(color, HEX_PATTERN);
        }
    });

    it("generates grayscale swatches monotonically from white to black", () => {
        const { grayscale } = generateColorPalette();

        assert.equal(grayscale[0], "#ffffff");
        assert.equal(grayscale[grayscale.length - 1], "#000000");

        for (let i = 0; i < grayscale.length; i++) {
            const color = grayscale[i];
            const r = Number.parseInt(color.slice(1, 3), 16);
            const g = Number.parseInt(color.slice(3, 5), 16);
            const b = Number.parseInt(color.slice(5, 7), 16);
            assert.equal(r, g);
            assert.equal(g, b);
            if (i > 0) {
                const prevR = Number.parseInt(grayscale[i - 1].slice(1, 3), 16);
                assert.ok(r < prevR);
            }
        }
    });

    it("decreases saturation as brightness increases in every hue column", () => {
        const { grid } = generateColorPalette();
        const cols = grid[0].length;

        for (let col = 0; col < cols; col++) {
            for (let row = 0; row < grid.length - 1; row++) {
                const brighter = hexToHsv(grid[row][col]);
                const darker = hexToHsv(grid[row + 1][col]);

                assert.ok(brighter.v > darker.v);
                assert.ok(brighter.s < darker.s);
            }
        }
    });

    it("generates distinct hues across columns", () => {
        const { grid } = generateColorPalette();
        const midRow = grid[Math.floor(grid.length / 2)];
        assert.equal(new Set(midRow).size, midRow.length);
    });

    it("supports custom dimensions and edge-case single steps", () => {
        const single = generateColorPalette({
            hueSteps: 1,
            brightnessSteps: 1,
            grayscaleSteps: 1,
        });
        assert.equal(single.grayscale.length, 1);
        assert.equal(single.grid.length, 1);
        assert.equal(single.grid[0].length, 1);
        assert.match(single.grayscale[0], HEX_PATTERN);
        assert.match(single.grid[0][0], HEX_PATTERN);

        const custom = generateColorPalette({
            hueSteps: 6,
            brightnessSteps: 4,
            grayscaleSteps: 5,
        });
        assert.equal(custom.grayscale.length, 5);
        assert.equal(custom.grid.length, 4);
        assert.equal(custom.grid[0].length, 6);
    });
});

describe("isLightHexColor", () => {
    it("distinguishes light and dark hex colors", () => {
        assert.equal(isLightHexColor("#ffffff"), true);
        assert.equal(isLightHexColor("#f5e6cc"), true);
        assert.equal(isLightHexColor("#000000"), false);
        assert.equal(isLightHexColor("#1e293b"), false);
    });
});
