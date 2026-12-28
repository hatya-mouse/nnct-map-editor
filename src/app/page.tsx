"use client";

import { useCallback, useEffect, useState } from "react";
import MapCanvas2D, { type DrawMode } from "@/components/map/MapCanvas2D";
import MapEditorHeader from "@/components/map/MapEditorHeader";
import { type SelectionActionId, matchSelectionShortcut } from "@/components/map/selectionActions";
import { useCanvasViewport } from "@/components/map/useCanvasViewport";
import { type MapData, TileType, addRoom, ensureFloor, removeRoom, renameRoom, resizeMap, setTile, setTileRect } from "@/lib/map";
import { type SelectionRect, type TileClipboard, clipSelectionRect, copyTileRect, cutTileRect, pasteTileRect } from "@/lib/selection";
import { saveMapToJson, loadMapFromJson } from "@/lib/serialization";
import { DEFAULT_MAP_SIZE, MAX_FLOOR, MIN_FLOOR } from "@/lib/consts";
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
    const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
    const [selection, setSelection] = useState<SelectionRect | null>(null);
    const [clipboard, setClipboard] = useState<TileClipboard | null>(null);
    const [isPasting, setIsPasting] = useState(false);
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

    const {
        cellPx,
        viewportRef,
        zoomOut,
        zoomIn,
        zoomReset,
        handleWheel,
        handlePanStart,
        handlePanMove,
        stopPanning,
    } = useCanvasViewport({ isMoveMode: !isPasting && drawMode === "move" });

    const activeFloor = map.floors.find((f) => f.level === floor) ?? map.floors[0];

    const changeFloor = (nextFloor: number) => {
        const clamped = Math.min(MAX_FLOOR, Math.max(MIN_FLOOR, nextFloor));
        if (clamped !== floor) {
            setSelection(null);
        }
        setFloor(clamped);
        setMap((prev) => ensureFloor(prev, clamped));
    };

    const handleDrawModeChange = (nextMode: DrawMode) => {
        setDrawMode(nextMode);
        setIsPasting(false);
        if (nextMode !== "select") {
            setSelection(null);
        }
    };

    const handleCopy = useCallback(() => {
        if (!activeFloor || !selection) return;
        const copied = copyTileRect(map, activeFloor.level, selection);
        if (copied) {
            setClipboard(copied);
        }
    }, [activeFloor, map, selection]);

    const handleCut = useCallback(() => {
        if (!activeFloor || !selection) return;
        const { map: nextMap, clipboard: cut } = cutTileRect(map, activeFloor.level, selection);
        if (!cut) return;
        setMap(nextMap);
        setClipboard(cut);
        setSelection(null);
        setIsPasting(true);
    }, [activeFloor, map, selection]);

    const handleSelectionAction = (action: SelectionActionId) => {
        if (action === "copy") {
            handleCopy();
        } else if (action === "cut") {
            handleCut();
        } else if (action === "paste" && clipboard) {
            setIsPasting((prev) => !prev);
        }
    };

    const handlePasteAt = (x: number, y: number) => {
        if (!activeFloor || !clipboard) return;
        setMap((prev) => pasteTileRect(prev, activeFloor.level, x, y, clipboard));
    };

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            const command = matchSelectionShortcut(event);
            if (!command) return;

            if (command === "copy" && selection && activeFloor) {
                event.preventDefault();
                handleCopy();
            } else if (command === "cut" && selection && activeFloor) {
                event.preventDefault();
                handleCut();
            } else if (command === "paste" && clipboard) {
                event.preventDefault();
                setIsPasting(true);
            } else if (command === "cancel" && (isPasting || selection)) {
                event.preventDefault();
                if (isPasting) {
                    setIsPasting(false);
                } else {
                    setSelection(null);
                }
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [activeFloor, clipboard, handleCopy, handleCut, isPasting, selection]);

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
            setSelection(null);
            setIsPasting(false);
            setClipboard(null);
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
                    setSelection((prev) => clipSelectionRect(prev, nextW, nextH));
                }}
                tool={tool}
                onToolChange={setTool}
                drawMode={drawMode}
                onDrawModeChange={handleDrawModeChange}
                canCopyOrCut={selection !== null}
                canPaste={clipboard !== null}
                isPasting={isPasting}
                onSelectionAction={handleSelectionAction}
                showRooms={showRooms}
                onToggleShowRooms={() => setShowRooms((prev) => !prev)}
                cellPx={cellPx}
                onZoomOut={zoomOut}
                onZoomIn={zoomIn}
                onZoomReset={zoomReset}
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
                        selection={selection}
                        clipboard={clipboard}
                        isPasting={isPasting}
                        onPaint={addItem}
                        onPaintRect={addRect}
                        onSelectionChange={setSelection}
                        onPasteAt={handlePasteAt}
                    />
                </div>
            </div>
        </main >
    );
}
