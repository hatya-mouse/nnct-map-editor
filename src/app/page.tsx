"use client";

import { useLayoutEffect, useRef, useState, type ChangeEvent, type WheelEvent } from "react";
import { DownloadIcon, UploadIcon, HandIcon, MinusIcon, PencilIcon, PlusIcon, RotateCcwIcon, SquareIcon, CuboidIcon } from "lucide-react";
import MapCanvas2D, { type DrawMode } from "../components/map/MapCanvas2D";
import { type MapData, TileType, addRoom, ensureFloor, resizeMap, setTile, setTileRect } from "@/lib/map";
import MapSizeInputs from "../components/map/MapSizeInputs";
import { saveMapToJson, loadMapFromJson } from "@/lib/serialization";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const DEFAULT_CELL_PX = 16;
const MIN_CELL_PX = 4;
const MAX_CELL_PX = 96;
const ZOOM_STEP_FACTOR = 1.25;
const MIN_FLOOR = -10;
const MAX_FLOOR = 9;
const DEFAULT_MAP_SIZE = 16;

function hasMapEdits(map: MapData): boolean {
    if (map.w !== DEFAULT_MAP_SIZE || map.h !== DEFAULT_MAP_SIZE) return true;
    if (map.floors.length > 1 || map.floors[0]?.level !== 0) return true;
    return map.floors.some(
        (f) => f.tiles.some((t) => t !== TileType.Empty) || f.props.length > 0 || f.rooms.length > 0,
    );
}

export default function Home() {
    const [floor, setFloor] = useState<number>(0);
    const [tool, setTool] = useState<TileType>(TileType.Floor);
    const [drawMode, setDrawMode] = useState<DrawMode>("pen");
    const [cellPx, setCellPx] = useState(DEFAULT_CELL_PX);
    const viewportRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const pendingZoomRef = useRef<{
        contentX: number;
        contentY: number;
        anchorX: number;
        anchorY: number;
        previousCellPx: number;
    } | null>(null);
    const panRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);

    const [map, setMap] = useState<MapData>({
        w: 16,
        h: 16,
        floors: [{
            level: 0,
            tiles: Array(16 * 16).fill(TileType.Empty),
            props: [],
            rooms: [],
        }],
    });

    const activeFloor = map.floors.find((f) => f.level === floor) ?? map.floors[0];

    const changeFloor = (nextFloor: number) => {
        const clamped = Math.min(MAX_FLOOR, Math.max(MIN_FLOOR, nextFloor));
        setFloor(clamped);
        setMap((prev) => ensureFloor(prev, clamped));
    };

    const handleLoadFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        try {
            const loaded = await loadMapFromJson(file);
            if (hasMapEdits(map) && !window.confirm("現在のマップへの変更は失われます。読み込みますか？")) {
                return;
            }
            const nextFloor = loaded.floors.some((f) => f.level === floor)
                ? floor
                : loaded.floors.some((f) => f.level === 0)
                    ? 0
                    : loaded.floors[0].level;
            setMap(loaded);
            setFloor(nextFloor);
        } catch (error) {
            const message = error instanceof Error ? error.message : "マップの読み込みに失敗しました。";
            window.alert(`JSONの読み込みに失敗しました: ${message}`);
        }
    };

    const addItem = (x: number, y: number) => {
        if (!activeFloor) return;
        setMap((prev) => setTile(prev, activeFloor.level, x, y, tool));
    };

    const addRect = (x1: number, y1: number, x2: number, y2: number) => {

        if (!activeFloor) return;
        if (drawMode === "rect") {
            setMap((prev) => setTileRect(prev, activeFloor.level, x1, y1, x2, y2, tool));
        } else if (drawMode === "room") {
            const newRoomName = window.prompt("部屋の名前を入力してください。", "新しい部屋") ?? "Room";
            setMap((prev) => addRoom(prev, activeFloor.level, x1, y1, x2, y2, newRoomName, newRoomName));
        }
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
            <header className="px-2 py-1 flex flex-row flex-wrap gap-2 items-center border-b bg-zinc-100">
                <span className="text-sm font-medium">階数</span>

                <Button
                    variant="outline"
                    size="icon"
                    aria-label="Decrement Floor"
                    disabled={floor <= MIN_FLOOR}
                    onClick={() => changeFloor(floor - 1)}
                >
                    <MinusIcon aria-hidden />
                </Button>
                <span className="w-12 text-center text-sm tabular-nums">
                    {(floor >= 0 ? floor + 1 : floor) ?? "-"}
                </span>
                <Button
                    variant="outline"
                    size="icon"
                    aria-label="Increment Floor"
                    disabled={floor >= MAX_FLOOR}
                    onClick={() => changeFloor(floor + 1)}
                >
                    <PlusIcon aria-hidden />
                </Button>

                <MapSizeInputs
                    width={map.w}
                    height={map.h}
                    onResize={(nextW, nextH) => {
                        setMap((prev) => resizeMap(prev, nextW, nextH));
                    }}
                />

                <Separator orientation="vertical" className="mx-1 h-5 data-vertical:self-center" />

                <select
                    value={tool}
                    onChange={(e) => setTool(Number(e.target.value) as TileType)}
                >
                    <option value={TileType.Empty}>空白</option>
                    <option value={TileType.Floor}>床</option>
                    <option value={TileType.Wall}>壁</option>
                </select>

                <Button
                    variant={drawMode === "pen" ? "default" : "outline"}
                    size="default"
                    aria-pressed={drawMode === "pen"}
                    onClick={() => setDrawMode("pen")}
                >
                    <PencilIcon aria-hidden data-icon="inline-start" />
                    ペン
                </Button>
                <Button
                    variant={drawMode === "rect" ? "default" : "outline"}
                    size="default"
                    aria-pressed={drawMode === "rect"}
                    onClick={() => setDrawMode("rect")}
                >
                    <SquareIcon aria-hidden data-icon="inline-start" />
                    四角
                </Button>
                <Button
                    variant={drawMode === "move" ? "default" : "outline"}
                    size="default"
                    aria-pressed={drawMode === "move"}
                    onClick={() => setDrawMode("move")}
                >
                    <HandIcon aria-hidden data-icon="inline-start" />
                    画面移動
                </Button>
                <Button
                    variant={drawMode === "room" ? "default" : "outline"}
                    size="default"
                    aria-pressed={drawMode === "room"}
                    onClick={() => setDrawMode("room")}
                >
                    <CuboidIcon aria-hidden data-icon="inline-start" />
                    部屋
                </Button>

                <div className="flex-1" />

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
                <Button
                    variant="outline"
                    size="default"
                    disabled={cellPx === DEFAULT_CELL_PX}
                    onClick={() => zoomTo(DEFAULT_CELL_PX)}
                >
                    <RotateCcwIcon aria-hidden data-icon="inline-start" />
                    ズームをリセット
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
                </Button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={handleLoadFile}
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
