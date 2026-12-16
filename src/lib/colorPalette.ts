export interface ColorPaletteOptions {
    /** Number of evenly spaced hue columns in the chromatic grid (default: 10). */
    hueSteps?: number;
    /** Number of brightness/saturation rows in the chromatic grid (default: 10). */
    brightnessSteps?: number;
    /** Number of grayscale swatches from white to black (default: same as hueSteps). */
    grayscaleSteps?: number;
    /** Brightness (HSV value) for the brightest chromatic row, in [0, 1] (default: 0.96). */
    maxBrightness?: number;
    /** Brightness (HSV value) for the darkest chromatic row, in [0, 1] (default: 0.25). */
    minBrightness?: number;
    /** Saturation (HSV saturation) at maxBrightness, in [0, 1] (default: 0.12). */
    minSaturation?: number;
    /** Saturation (HSV saturation) at minBrightness, in [0, 1] (default: 0.85). */
    maxSaturation?: number;
}

export interface ColorPalette {
    /** Grayscale hex colors ordered from lightest (#ffffff) to darkest (#000000). */
    grayscale: string[];
    /**
     * 2D chromatic hex color grid indexed as `grid[row][col]`.
     * Rows run from brightest (lowest saturation) to darkest (highest saturation);
     * columns span hues evenly around the color wheel.
     */
    grid: string[][];
}

export const DEFAULT_PALETTE_OPTIONS: Required<ColorPaletteOptions> = {
    hueSteps: 10,
    brightnessSteps: 10,
    grayscaleSteps: 10,
    maxBrightness: 0.96,
    minBrightness: 0.25,
    minSaturation: 0.12,
    maxSaturation: 0.85,
};

function clamp01(value: number): number {
    if (!Number.isFinite(value)) return 0;
    return Math.min(1, Math.max(0, value));
}

function normalizeStepCount(value: number, fallback: number): number {
    if (!Number.isFinite(value)) return fallback;
    return Math.max(1, Math.floor(value));
}

function channelToHex(channel: number): string {
    return Math.round(clamp01(channel) * 255)
        .toString(16)
        .padStart(2, "0");
}

/**
 * Converts an HSV color to a lowercase `#rrggbb` hex string.
 *
 * @param hue Hue angle in degrees (wrapped into [0, 360)).
 * @param saturation Saturation in [0, 1].
 * @param value Brightness (value) in [0, 1].
 */
export function hsvToHex(hue: number, saturation: number, value: number): string {
    const h = Number.isFinite(hue) ? ((hue % 360) + 360) % 360 : 0;
    const s = clamp01(saturation);
    const v = clamp01(value);

    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;

    let r = 0;
    let g = 0;
    let b = 0;

    if (h < 60) {
        r = c;
        g = x;
    } else if (h < 120) {
        r = x;
        g = c;
    } else if (h < 180) {
        g = c;
        b = x;
    } else if (h < 240) {
        g = x;
        b = c;
    } else if (h < 300) {
        r = x;
        b = c;
    } else {
        r = c;
        b = x;
    }

    return `#${channelToHex(r + m)}${channelToHex(g + m)}${channelToHex(b + m)}`;
}

/**
 * Generates a grayscale row and a 2D chromatic palette (default 10x10)
 * computed mathematically in HSV space without hardcoded color codes.
 * Brighter rows have lower saturation and darker rows have higher saturation.
 */
export function generateColorPalette(options: ColorPaletteOptions = {}): ColorPalette {
    const hueSteps = normalizeStepCount(
        options.hueSteps ?? DEFAULT_PALETTE_OPTIONS.hueSteps,
        DEFAULT_PALETTE_OPTIONS.hueSteps,
    );
    const brightnessSteps = normalizeStepCount(
        options.brightnessSteps ?? DEFAULT_PALETTE_OPTIONS.brightnessSteps,
        DEFAULT_PALETTE_OPTIONS.brightnessSteps,
    );
    const grayscaleSteps = normalizeStepCount(
        options.grayscaleSteps ?? hueSteps,
        hueSteps,
    );

    const rawMinBrightness = clamp01(
        options.minBrightness ?? DEFAULT_PALETTE_OPTIONS.minBrightness,
    );
    const rawMaxBrightness = clamp01(
        options.maxBrightness ?? DEFAULT_PALETTE_OPTIONS.maxBrightness,
    );
    const minBrightness = Math.min(rawMinBrightness, rawMaxBrightness);
    const maxBrightness = Math.max(rawMinBrightness, rawMaxBrightness);

    const rawMinSaturation = clamp01(
        options.minSaturation ?? DEFAULT_PALETTE_OPTIONS.minSaturation,
    );
    const rawMaxSaturation = clamp01(
        options.maxSaturation ?? DEFAULT_PALETTE_OPTIONS.maxSaturation,
    );
    const minSaturation = Math.min(rawMinSaturation, rawMaxSaturation);
    const maxSaturation = Math.max(rawMinSaturation, rawMaxSaturation);

    const grayscale: string[] = [];
    for (let i = 0; i < grayscaleSteps; i++) {
        const value = grayscaleSteps === 1 ? 0.5 : 1 - i / (grayscaleSteps - 1);
        grayscale.push(hsvToHex(0, 0, value));
    }

    const grid: string[][] = [];
    for (let row = 0; row < brightnessSteps; row++) {
        // t = 0 is the brightest row (lowest saturation); t = 1 is the darkest row (highest saturation).
        const t = brightnessSteps === 1 ? 0.5 : row / (brightnessSteps - 1);
        const brightness = maxBrightness - (maxBrightness - minBrightness) * t;
        const saturation = minSaturation + (maxSaturation - minSaturation) * t;

        const rowColors: string[] = [];
        for (let col = 0; col < hueSteps; col++) {
            const hue = (col / hueSteps) * 360;
            rowColors.push(hsvToHex(hue, saturation, brightness));
        }
        grid.push(rowColors);
    }

    return { grayscale, grid };
}

/**
 * Returns true if a `#rrggbb` hex color is visually light enough to require
 * a dark foreground indicator (e.g. a dark checkmark on a light swatch).
 */
export function isLightHexColor(hex: string): boolean {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return true;
    const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
    const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
    const b = Number.parseInt(hex.slice(5, 7), 16) / 255;
    // Standard ITU-R BT.709 perceived brightness threshold.
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return luminance > 0.6;
}
