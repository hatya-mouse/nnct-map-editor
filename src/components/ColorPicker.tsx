"use client";

import { useMemo, useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { CheckIcon } from "lucide-react";
import { cn } from "cn";
import { Separator } from "@/components/ui/separator";
import {
    generateColorPalette,
    isLightHexColor,
    type ColorPaletteOptions,
} from "@/lib/colorPalette";

export interface ColorPickerProps {
    /** Currently selected `#rrggbb` hex color. */
    value: string;
    /** Called with the selected lowercase `#rrggbb` hex color. */
    onChange: (color: string) => void;
    /** Optional overrides for the generated palette grid. */
    paletteOptions?: ColorPaletteOptions;
    /** Accessible label for the square trigger button. */
    ariaLabel?: string;
    /** Disables opening the color palette. */
    disabled?: boolean;
    /** Additional classes applied to the trigger button. */
    className?: string;
}

interface ColorSwatchProps {
    color: string;
    selected: boolean;
    onSelect: (color: string) => void;
}

function ColorSwatch({ color, selected, onSelect }: ColorSwatchProps) {
    const isLight = isLightHexColor(color);

    return (
        <button
            type="button"
            aria-label={color}
            aria-pressed={selected}
            title={color}
            onClick={() => onSelect(color)}
            style={{ backgroundColor: color }}
            className={cn(
                "relative flex size-5 cursor-pointer items-center justify-center rounded-sm border border-black/15 transition-transform outline-none hover:z-10 hover:scale-110 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-popover dark:border-white/20",
                selected && "z-10 ring-2 ring-foreground ring-offset-1 ring-offset-popover",
            )}
        >
            {selected && (
                <CheckIcon
                    aria-hidden
                    className={cn("size-3 stroke-[2.5]", isLight ? "text-zinc-900" : "text-white")}
                />
            )}
        </button>
    );
}

export default function ColorPicker({
    value,
    onChange,
    paletteOptions,
    ariaLabel = "色を選択",
    disabled = false,
    className,
}: ColorPickerProps) {
    const [open, setOpen] = useState(false);

    const hueSteps = paletteOptions?.hueSteps;
    const brightnessSteps = paletteOptions?.brightnessSteps;
    const grayscaleSteps = paletteOptions?.grayscaleSteps;
    const maxBrightness = paletteOptions?.maxBrightness;
    const minBrightness = paletteOptions?.minBrightness;
    const minSaturation = paletteOptions?.minSaturation;
    const maxSaturation = paletteOptions?.maxSaturation;

    const palette = useMemo(
        () =>
            generateColorPalette({
                hueSteps,
                brightnessSteps,
                grayscaleSteps,
                maxBrightness,
                minBrightness,
                minSaturation,
                maxSaturation,
            }),
        [
            hueSteps,
            brightnessSteps,
            grayscaleSteps,
            maxBrightness,
            minBrightness,
            minSaturation,
            maxSaturation,
        ],
    );

    const normalizedValue = value.toLowerCase();
    const chromaticColumns = palette.grid[0]?.length ?? 1;

    const handleSelect = (color: string) => {
        onChange(color);
        setOpen(false);
    };

    return (
        <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger
                type="button"
                disabled={disabled}
                aria-label={ariaLabel}
                title={value}
                style={{ backgroundColor: value }}
                className={cn(
                    "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-black/20 shadow-xs transition-all outline-none hover:brightness-95 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 dark:border-white/25",
                    className,
                )}
            />

            <Popover.Portal>
                <Popover.Positioner side="bottom" align="start" sideOffset={6} className="z-50">
                    <Popover.Popup
                        aria-label="カラーパレット"
                        className="flex flex-col gap-2 rounded-xl bg-popover p-3 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
                    >
                        <div
                            role="group"
                            aria-label="グレースケール"
                            className="grid gap-1"
                            style={{
                                gridTemplateColumns: `repeat(${palette.grayscale.length}, minmax(0, 1fr))`,
                            }}
                        >
                            {palette.grayscale.map((color, index) => (
                                <ColorSwatch
                                    key={`gray-${index}-${color}`}
                                    color={color}
                                    selected={normalizedValue === color}
                                    onSelect={handleSelect}
                                />
                            ))}
                        </div>

                        <Separator orientation="horizontal" />

                        <div
                            role="group"
                            aria-label="カラーグリッド"
                            className="grid gap-1"
                            style={{
                                gridTemplateColumns: `repeat(${chromaticColumns}, minmax(0, 1fr))`,
                            }}
                        >
                            {palette.grid.map((row, rowIndex) =>
                                row.map((color, colIndex) => (
                                    <ColorSwatch
                                        key={`cell-${rowIndex}-${colIndex}-${color}`}
                                        color={color}
                                        selected={normalizedValue === color}
                                        onSelect={handleSelect}
                                    />
                                )),
                            )}
                        </div>
                    </Popover.Popup>
                </Popover.Positioner>
            </Popover.Portal>
        </Popover.Root>
    );
}
