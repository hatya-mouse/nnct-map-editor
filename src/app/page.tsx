"use client";

import { useLayoutEffect, useRef, useState, type WheelEvent } from "react";
import { DownloadIcon, HandIcon, MinusIcon, PencilIcon, PlusIcon, RotateCcwIcon, SquareIcon } from "lucide-react";
import MapCanvas2D, { type DrawMode } from "./map/MapCanvas2D";
import { type FloorData, type MapData, TileType, setTile, setTileRect } from "@/lib/map";
import { saveMapToJson } from "@/lib/serialization";
import { Button } from "@/components/ui/button";
import {
    NumberInput,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
    NumberInputInput,
} from "@/components/ui/number-input";
import { Separator } from "@/components/ui/separator";

const DEFAULT_CELL_PX = 16;
const MIN_CELL_PX = 4;
const MAX_CELL_PX = 96;
const ZOOM_STEP_FACTOR = 1.25;

export default function Home() {
    const [floor, setFloor] = useState<number>(1);
    const [tool, setTool] = useState<TileType>(TileType.Floor);
    const [drawMode, setDrawMode] = useState<DrawMode>("pen");
    const [cellPx, setCellPx] = useState(DEFAULT_CELL_PX);
    const viewportRef = useRef<HTMLDivElement>(null);
    const pendingZoomRef = useRef<{
        contentX: number;
        contentY: number;
        anchorX: number;
        anchorY: number;
        previousCellPx: number;
    } | null>(null);
    const panRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);

    const [map, setMap] = useState<MapData>({
        floors: [{
            level: 1,
            w: 16,
            h: 16,
            tiles: Array(16 * 16).fill(TileType.Empty),
            props: [],
            rooms: [],
        }]
    });

    const updateCurrentFloor = (updater: (currentFloor: FloorData) => FloorData) => {
        setMap((prev) => ({
            ...prev,
            floors: prev.floors.map((f) => (f.level === floor ? updater(f) : f)),
        }));
    };

    const addItem = (x: number, y: number) => {
        updateCurrentFloor((currentFloor) => setTile(currentFloor, x, y, tool));
    };

    const addRect = (x1: number, y1: number, x2: number, y2: number) => {
        updateCurrentFloor((currentFloor) => setTileRect(currentFloor, x1, y1, x2, y2, tool));
    };

    const zoomTo = (nextCellPx: number, anchorX?: number, anchorY?: number) => {
        const next = Math.min(MAX_CELL_PX, Math.max(MIN_CELL_PX, nextCellPx));
        if (next === cellPx) return;

        const viewport = viewportRef.current;
        if (viewport) {
            const rect = viewport.getBoundingClientRect();
            const x = anchorX ?? rect.width / 2;
            const y = anchorY ?? rect.height / 2;
            pendingZoomRef.current = {
                contentX: viewport.scrollLeft + x,
                contentY: viewport.scrollTop + y,
                anchorX: x,
                anchorY: y,
                previousCellPx: cellPx,
            };
        }

        setCellPx(next);
    };

    useLayoutEffect(() => {
        const viewport = viewportRef.current;
        const pendingZoom = pendingZoomRef.current;
        if (!viewport || !pendingZoom) return;

        viewport.scrollLeft = pendingZoom.contentX * cellPx / pendingZoom.previousCellPx - pendingZoom.anchorX;
        viewport.scrollTop = pendingZoom.contentY * cellPx / pendingZoom.previousCellPx - pendingZoom.anchorY;
        pendingZoomRef.current = null;
    }, [cellPx]);

    const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
        if (!event.ctrlKey && !event.metaKey) return;
        event.preventDefault();

        const rect = event.currentTarget.getBoundingClientRect();
        zoomTo(
            Math.round(cellPx * Math.exp(-event.deltaY * 0.001)),
            event.clientX - rect.left,
            event.clientY - rect.top,
        );
    };

    const handlePanStart = (event: React.PointerEvent<HTMLDivElement>) => {
        const isPanButton = event.button === 1 || (drawMode === "move" && event.button === 0);
        if (!isPanButton) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        panRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    };

    const handlePanMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const pan = panRef.current;
        if (!pan || pan.pointerId !== event.pointerId) return;

        event.currentTarget.scrollLeft -= event.clientX - pan.x;
        event.currentTarget.scrollTop -= event.clientY - pan.y;
        panRef.current = { ...pan, x: event.clientX, y: event.clientY };
    };

    const stopPanning = () => {
        panRef.current = null;
    };

    return (
        <main className="w-screen h-screen flex flex-col gap-0">
            <header className="h-12 shrink-0 px-2 py-1 flex flex-row gap-2 items-center">
                <NumberInput
                    className="w-full max-w-48"
                    value={floor}
                    onValueChange={({ value }) => setFloor(parseInt(value))}
                >
                    <NumberInputGroup>
                        <NumberInputDecrement />
                        <NumberInputInput />
                        <NumberInputIncrement />
                    </NumberInputGroup>
                </NumberInput>

                <select
                    value={tool}
                    onChange={(e) => setTool(Number(e.target.value) as TileType)}
                >
                    <option value={TileType.Empty}>空白</option>
                    <option value={TileType.Floor}>床</option>
                    <option value={TileType.Wall}>壁</option>
                </select>

                <Separator orientation="vertical" className="mx-1 h-5 data-vertical:self-center" />
                <div className="flex items-center gap-1" role="group" aria-label="Draw mode">
                    <Button
                        variant={drawMode === "pen" ? "default" : "outline"}
                        size="default"
                        aria-pressed={drawMode === "pen"}
                        onClick={() => setDrawMode("pen")}
                    >
                        <PencilIcon aria-hidden data-icon="inline-start" />
                        Pen
                    </Button>
                    <Button
                        variant={drawMode === "rect" ? "default" : "outline"}
                        size="default"
                        aria-pressed={drawMode === "rect"}
                        onClick={() => setDrawMode("rect")}
                    >
                        <SquareIcon aria-hidden data-icon="inline-start" />
                        Rectangle
                    </Button>
                    <Button
                        variant={drawMode === "move" ? "default" : "outline"}
                        size="default"
                        aria-pressed={drawMode === "move"}
                        onClick={() => setDrawMode("move")}
                    >
                        <HandIcon aria-hidden data-icon="inline-start" />
                        Move
                    </Button>
                </div>

                <span className="hidden text-xs text-muted-foreground sm:inline">
                    Ctrl/⌘ + wheel to zoom · middle-drag to pan
                </span>
                <div className="ml-auto flex items-center gap-1" role="group" aria-label="Zoom controls">
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Zoom out"
                        disabled={cellPx <= MIN_CELL_PX}
                        onClick={() => zoomTo(Math.round(cellPx / ZOOM_STEP_FACTOR))}
                    >
                        <MinusIcon aria-hidden />
                    </Button>
                    <span className="w-12 text-center text-sm tabular-nums">
                        {Math.round((cellPx / DEFAULT_CELL_PX) * 100)}%
                    </span>
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Zoom in"
                        disabled={cellPx >= MAX_CELL_PX}
                        onClick={() => zoomTo(Math.round(cellPx * ZOOM_STEP_FACTOR))}
                    >
                        <PlusIcon aria-hidden />
                    </Button>
                    <Separator orientation="vertical" className="mx-1 h-5 data-vertical:self-center" />
                    <Button
                        variant="outline"
                        size="default"
                        disabled={cellPx === DEFAULT_CELL_PX}
                        onClick={() => zoomTo(DEFAULT_CELL_PX)}
                    >
                        <RotateCcwIcon aria-hidden data-icon="inline-start" />
                        Reset
                    </Button>
                    <Separator orientation="vertical" className="mx-1 h-5 data-vertical:self-center" />
                    <Button
                        variant="outline"
                        size="default"
                        onClick={() => {
                            saveMapToJson(map);
                        }}
                    >
                        <DownloadIcon aria-hidden data-icon="inline-start" />
                        Save JSON
                    </Button>
                </div>
            </header>

            <div
                ref={viewportRef}
                onWheel={handleWheel}
                onPointerDown={handlePanStart}
                onPointerMove={handlePanMove}
                onPointerUp={stopPanning}
                onPointerCancel={stopPanning}
                onLostPointerCapture={stopPanning}
                className="min-h-0 flex-1 overflow-auto"
            >
                <MapCanvas2D
                    mapData={map}
                    level={floor}
                    cellPx={cellPx}
                    drawMode={drawMode}
                    activeTile={tool}
                    onPaint={addItem}
                    onPaintRect={addRect}
                />
            </div>
        </main>
    );
}
