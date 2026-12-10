"use client";

import { useId, useState } from "react";
import { MAX_MAP_SIZE, MIN_MAP_SIZE } from "@/lib/map";
import {
    NumberInput,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
    NumberInputInput,
} from "@/components/ui/number-input";

interface DimensionFieldProps {
    label: string;
    value: number;
    onCommit: (nextValue: number) => void;
}

function DimensionField({ label, value, onCommit }: DimensionFieldProps) {
    const inputId = useId();
    // Keep intermediate edits in local draft state so typing multi-digit sizes does not truncate the map mid-entry.
    const [draft, setDraft] = useState<string | null>(null);
    const displayValue = draft ?? value;

    const handleCommit = (committed: number | null) => {
        setDraft(null);
        if (committed === null || !Number.isFinite(committed)) return;

        const clamped = Math.min(MAX_MAP_SIZE, Math.max(MIN_MAP_SIZE, Math.round(committed)));
        if (clamped !== value) {
            onCommit(clamped);
        }
    };

    return (
        <div className="flex items-center gap-1.5">
            <label htmlFor={inputId} className="text-sm font-medium whitespace-nowrap">
                {label}
            </label>
            <NumberInput
                id={inputId}
                className="w-28"
                min={MIN_MAP_SIZE}
                max={MAX_MAP_SIZE}
                step={1}
                formatOptions={{ maximumFractionDigits: 0 }}
                value={displayValue}
                onValueChange={({ value: next }) => setDraft(next)}
                onValueCommitted={handleCommit}
            >
                <NumberInputGroup>
                    <NumberInputDecrement />
                    <NumberInputInput
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.currentTarget.blur();
                            }
                        }}
                    />
                    <NumberInputIncrement />
                </NumberInputGroup>
            </NumberInput>
        </div>
    );
}

interface MapSizeInputsProps {
    width: number;
    height: number;
    onResize: (nextWidth: number, nextHeight: number) => void;
}

export default function MapSizeInputs({
    width,
    height,
    onResize,
}: MapSizeInputsProps) {
    return (
        <>
            <DimensionField
                label="幅"
                value={width}
                onCommit={(nextWidth) => onResize(nextWidth, height)}
            />
            <DimensionField
                label="高さ"
                value={height}
                onCommit={(nextHeight) => onResize(width, nextHeight)}
            />
        </>
    );
}
