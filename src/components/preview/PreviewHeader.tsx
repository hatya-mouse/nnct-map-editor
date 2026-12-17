"use client";

import { ChangeEvent, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { MinusIcon, PlusIcon, UploadIcon } from "lucide-react";

export default function PreviewHeader({
    floor,
    allowedFloors,
    onFloorChange,
    onLoadFile
}: {
    floor?: number | undefined;
    allowedFloors?: number[] | undefined;
    onFloorChange?: (nextFloor: number) => void | undefined;
    onLoadFile: (file: File) => void;
}) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Get the index of the current floor in allowedFloors array to determine if increment/decrement buttons should be disabled
    const currentFloorIndex = useMemo(() => {
        if (!allowedFloors) return -1;
        return allowedFloors.findIndex((f) => f === floor);
    }, [floor, allowedFloors]);

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        onLoadFile(file);
    };

    return (
        <header className="flex flex-row px-2 py-1 items-center justify-between gap-2 border-b bg-zinc-100">
            {(floor !== undefined && allowedFloors !== undefined && onFloorChange !== undefined)
                ? <div className="flex flex-row items-center gap-2">
                    <span className="text-sm font-medium">階数</span>
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Decrement Floor"
                        disabled={currentFloorIndex <= 0}
                        onClick={() => onFloorChange(allowedFloors[currentFloorIndex - 1])}
                    >
                        <MinusIcon aria-hidden />
                    </Button>
                    <span className="w-12 text-center text-sm tabular-nums">
                        {floor >= 0 ? floor + 1 : floor}
                    </span>
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Increment Floor"
                        disabled={currentFloorIndex >= allowedFloors.length - 1}
                        onClick={() => onFloorChange(allowedFloors[currentFloorIndex + 1])}
                    >
                        <PlusIcon aria-hidden />
                    </Button>
                </div> : <div></div>}

            <div className="flex flex-row items-center gap-2">
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={handleFileChange}
                />
                <Button
                    variant="outline"
                    size="default"
                    aria-label="JSONを読み込む"
                    onClick={() => {
                        fileInputRef.current?.click();
                    }}
                >
                    <UploadIcon aria-hidden data-icon="inline-start" />
                </Button>
            </div>
        </header>
    );
}