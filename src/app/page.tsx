"use client";

import { useLayoutEffect, useRef, useState, type WheelEvent } from "react";
import MapCanvas2D, { type DrawMode } from "@/components/map/MapCanvas2D";
import MapEditorHeader from "@/components/map/MapEditorHeader";
import { type MapData, TileType, addRoom, ensureFloor, removeRoom, renameRoom, resizeMap, setTile, setTileRect } from "@/lib/map";
import { saveMapToJson, loadMapFromJson } from "@/lib/serialization";
import { DEFAULT_CELL_PX, DEFAULT_MAP_SIZE, MAX_CELL_PX, MAX_FLOOR, MIN_CELL_PX, MIN_FLOOR, ZOOM_STEP_FACTOR } from "@/lib/consts";
import RoomList from "@/components/RoomList";
import { Separator } from "@base-ui/react";

function hasMapEdits(map: MapData): boolean {
    if (map.w !== DEFAULT_MAP_SIZE || map.h !== DEFAULT_MAP_SIZE) return true;
    if (map.floors.length > 1 || map.floors[0]?.level !== 0) return true;
    return map.floors.some(
        (f) => f.tiles.some((t) => t !== TileType.Empty) || f.props.length > 0 || f.rooms.length > 0,
    );
}

export default function Home() {
    const [sidebarShown, setSidebarShown] = useState<boolean>(false);
    const [floor, setFloor] = useState<number>(0);
    const [selectedColor, setSelectedColor] = useState<string>("#ffffff");
    const [tool, setTool] = useState<TileType>(TileType.Floor);
    const [drawMode, setDrawMode] = useState<DrawMode>("pen");
    const [showRooms, setShowRooms] = useState(true);
    const [cellPx, setCellPx] = useState(DEFAULT_CELL_PX);
    const [selectedRoom, setSelectedRoom] = useState<string | null>(null);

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
        w: 16,
        h: 16,
        floors: [{
            level: 0,
            tiles: Array(16 * 16).fill(TileType.Empty),
            tileColors: Array(16 * 16).fill(null),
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

    const handleLoadFile = async (file: File) => {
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
            setMap((prev) => setTileRect(prev, activeFloor.level, x1, y1, x2, y2, tool, selectedColor));
        } else if (drawMode === "room") {
            setMap((prev) => addRoom(prev, activeFloor.level, x1, y1, x2, y2, "部屋"));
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
            <MapEditorHeader
                sidebarShown={sidebarShown}
                setSidebarShown={setSidebarShown}
                selectedColor={selectedColor}
                setSelectedColor={setSelectedColor}
                floor={floor}
                onFloorChange={changeFloor}
                mapWidth={map.w}
                mapHeight={map.h}
                onResize={(nextW, nextH) => {
                    setMap((prev) => resizeMap(prev, nextW, nextH));
                }}
                tool={tool}
                onToolChange={setTool}
                drawMode={drawMode}
                onDrawModeChange={setDrawMode}
                showRooms={showRooms}
                onToggleShowRooms={() => setShowRooms((prev) => !prev)}
                cellPx={cellPx}
                onZoomOut={() => zoomTo(Math.round(cellPx / ZOOM_STEP_FACTOR))}
                onZoomIn={() => zoomTo(Math.round(cellPx * ZOOM_STEP_FACTOR))}
                onZoomReset={() => zoomTo(DEFAULT_CELL_PX)}
                onExport={() => {
                    saveMapToJson(map);
                }}
                onLoadFile={handleLoadFile}
            />

            <div className="flex-1 flex flex-row gap-0 overflow-auto min-h-0">
                {sidebarShown && <>
                    <RoomList
                        mapData={map}
                        floor={floor}
                        selectedRoom={selectedRoom}
                        onSelectRoom={setSelectedRoom}
                        onRenameRoom={(room, newName) => setMap((prev) => renameRoom(prev, floor, room, newName))}
                        onRemoveRoom={(room) => setMap((prev) => removeRoom(prev, floor, room))}
                    />

                    <Separator orientation="vertical" className="h-full" />
                </>}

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
                        activeColor={selectedColor}
                        showRooms={showRooms}
                        selectedRoom={selectedRoom}
                        onPaint={addItem}
                        onPaintRect={addRect}
                    />
                </div>
            </div>
        </main >
    );
}
