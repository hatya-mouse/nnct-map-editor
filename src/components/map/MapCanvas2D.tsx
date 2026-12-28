import { useEffect, useRef, useState } from "react";
import { type MapData, TileType } from "@/lib/map";
import { type SelectionRect, type TileClipboard, clipSelectionRect, createSelectionRect } from "@/lib/selection";
import {
    EMPTY_COLOR,
    drawClipboardPreview,
    drawGrid,
    drawRectFillPreview,
    drawRectOutline,
    drawRooms,
    drawTiles,
} from "./mapRenderer";

export type DrawMode = "pen" | "rect" | "move" | "room" | "select";

interface CellCoord {
    x: number;
    y: number;
}

export default function MapCanvas2D({
    mapData,
    level = 0,
    cellPx = 16,
    drawMode = "pen",
    activeTile = TileType.Floor,
    activeColor = "#ffffff",
    showRooms = true,
    selectedRoom = null,
    selection = null,
    clipboard = null,
    isPasting = false,
    onPaint = () => { },
    onPaintRect = () => { },
    onSelectionChange = () => { },
    onPasteAt = () => { },
}: {
    mapData: MapData;
    level?: number;
    cellPx?: number;
    drawMode?: DrawMode;
    activeTile?: TileType;
    activeColor?: string;
    showRooms?: boolean;
    selectedRoom?: string | null;
    selection?: SelectionRect | null;
    clipboard?: TileClipboard | null;
    isPasting?: boolean;
    onPaint?: (x: number, y: number) => void;
    onPaintRect?: (x1: number, y1: number, x2: number, y2: number) => void;
    onSelectionChange?: (selection: SelectionRect | null) => void;
    onPasteAt?: (x: number, y: number) => void;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawingRef = useRef(false);
    const lastCellRef = useRef<CellCoord | null>(null);
    const rectDragRef = useRef<{ start: CellCoord; end: CellCoord } | null>(null);
    const [rectPreview, setRectPreview] = useState<{ start: CellCoord; end: CellCoord } | null>(null);
    const isPastePointerDownRef = useRef(false);
    const pasteCellRef = useRef<CellCoord | null>(null);
    const [pasteCell, setPasteCell] = useState<CellCoord | null>(null);

    const floor = mapData.floors.find((f) => f.level === level) ?? mapData.floors[0];
    const isPasteActive = isPasting && clipboard !== null;
    const activePasteCell = isPasteActive ? pasteCell : null;
    const activeRectPreview =
        !isPasteActive && (drawMode === "rect" || drawMode === "room" || drawMode === "select")
            ? rectPreview
            : null;

    // MARK: Canvas rendering
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !floor) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const previewRect: SelectionRect | null = activeRectPreview
            ? {
                x: Math.min(activeRectPreview.start.x, activeRectPreview.end.x),
                y: Math.min(activeRectPreview.start.y, activeRectPreview.end.y),
                w: Math.abs(activeRectPreview.end.x - activeRectPreview.start.x) + 1,
                h: Math.abs(activeRectPreview.end.y - activeRectPreview.start.y) + 1,
            }
            : null;

        drawTiles(ctx, floor, mapData.w, mapData.h, cellPx, EMPTY_COLOR);

        if (isPasteActive && clipboard && activePasteCell) {
            drawClipboardPreview(
                ctx,
                clipboard,
                activePasteCell.x,
                activePasteCell.y,
                mapData.w,
                mapData.h,
                cellPx,
                EMPTY_COLOR,
            );
        } else if (previewRect && (drawMode === "rect" || drawMode === "room")) {
            drawRectFillPreview(ctx, previewRect, cellPx, activeTile, activeColor, EMPTY_COLOR);
        }

        drawGrid(ctx, mapData.w, mapData.h, cellPx);

        if (showRooms) {
            drawRooms(ctx, floor.rooms, cellPx, selectedRoom);
        }

        const pasteOutlineRect =
            isPasteActive && clipboard && activePasteCell
                ? clipSelectionRect(
                    { x: activePasteCell.x, y: activePasteCell.y, w: clipboard.w, h: clipboard.h },
                    mapData.w,
                    mapData.h,
                )
                : null;
        const outlineRect = isPasteActive
            ? pasteOutlineRect
            : (previewRect ?? (drawMode === "select" ? selection : null));
        if (outlineRect) {
            drawRectOutline(ctx, outlineRect, cellPx);
        }
    }, [floor, selectedRoom, mapData.w, mapData.h, cellPx, drawMode, activeRectPreview, selection, clipboard, isPasteActive, activePasteCell, activeTile, activeColor, showRooms]);

    if (!floor) return null;

    // MARK: Pointer handling
    const getCellFromEvent = (e: React.PointerEvent<HTMLCanvasElement>): CellCoord => {
        const rect = e.currentTarget.getBoundingClientRect();
        const scaleX = e.currentTarget.width / rect.width;
        const scaleY = e.currentTarget.height / rect.height;

        return {
            x: Math.floor(((e.clientX - rect.left) * scaleX) / cellPx),
            y: Math.floor(((e.clientY - rect.top) * scaleY) / cellPx),
        };
    };

    const clampCell = ({ x, y }: CellCoord): CellCoord => ({
        x: Math.max(0, Math.min(mapData.w - 1, x)),
        y: Math.max(0, Math.min(mapData.h - 1, y)),
    });

    const isInsideBounds = ({ x, y }: CellCoord) =>
        x >= 0 && x < mapData.w && y >= 0 && y < mapData.h;

    const emitCell = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const cell = getCellFromEvent(e);
        if (!isInsideBounds(cell)) return;
        if (lastCellRef.current?.x === cell.x && lastCellRef.current?.y === cell.y) return;

        lastCellRef.current = cell;
        onPaint(cell.x, cell.y);
    };

    const updatePasteCell = (nextCell: CellCoord | null) => {
        const prev = pasteCellRef.current;
        if (prev?.x === nextCell?.x && prev?.y === nextCell?.y) return;
        pasteCellRef.current = nextCell;
        setPasteCell(nextCell);
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        // Do not accept right-clicks or other buttons
        if (e.button !== 0) return;

        if (isPasteActive) {
            const cell = getCellFromEvent(e);
            if (!isInsideBounds(cell)) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            isPastePointerDownRef.current = true;
            updatePasteCell(cell);
            return;
        }

        if (drawMode === "move") return;

        if (drawMode === "rect" || drawMode === "room" || drawMode === "select") {
            const start = getCellFromEvent(e);
            if (!isInsideBounds(start)) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const nextRect = { start, end: start };
            rectDragRef.current = nextRect;
            setRectPreview(nextRect);
            return;
        }

        e.currentTarget.setPointerCapture(e.pointerId);
        isDrawingRef.current = true;
        emitCell(e);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (isPasteActive) {
            const rawCell = getCellFromEvent(e);
            if (isPastePointerDownRef.current) {
                updatePasteCell(clampCell(rawCell));
            } else {
                updatePasteCell(isInsideBounds(rawCell) ? rawCell : null);
            }
            return;
        }

        if (pasteCellRef.current !== null) {
            updatePasteCell(null);
        }

        if (drawMode === "rect" || drawMode === "room" || drawMode === "select") {
            const currentRect = rectDragRef.current;
            if (!currentRect) return;
            const nextEnd = clampCell(getCellFromEvent(e));
            if (currentRect.end.x === nextEnd.x && currentRect.end.y === nextEnd.y) return;

            const nextRect = { start: currentRect.start, end: nextEnd };
            rectDragRef.current = nextRect;
            setRectPreview(nextRect);
            return;
        }

        if (!isDrawingRef.current) return;
        emitCell(e);
    };

    const finishDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (isPastePointerDownRef.current) {
            isPastePointerDownRef.current = false;
            const target = pasteCellRef.current ?? clampCell(getCellFromEvent(e));
            onPasteAt(target.x, target.y);
            if (e.pointerType === "touch") {
                updatePasteCell(null);
            }
            return;
        }

        if (rectDragRef.current) {
            const { start, end } = rectDragRef.current;
            rectDragRef.current = null;
            setRectPreview(null);
            if (drawMode === "select") {
                onSelectionChange(createSelectionRect(start.x, start.y, end.x, end.y, mapData.w, mapData.h));
            } else {
                onPaintRect(start.x, start.y, end.x, end.y);
            }
        }
        isDrawingRef.current = false;
        lastCellRef.current = null;
    };

    const cancelDrawing = () => {
        isPastePointerDownRef.current = false;
        isDrawingRef.current = false;
        lastCellRef.current = null;
        rectDragRef.current = null;
        setRectPreview(null);
    };

    const handlePointerLeave = () => {
        if (!isPastePointerDownRef.current) {
            updatePasteCell(null);
        }
    };

    // MARK: DOM
    return (
        <canvas
            ref={canvasRef}
            width={mapData.w * cellPx}
            height={mapData.h * cellPx}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrawing}
            onPointerCancel={cancelDrawing}
            onLostPointerCapture={cancelDrawing}
            onPointerLeave={handlePointerLeave}
            className={`block touch-none border border-zinc-700 ${!isPasteActive && drawMode === "move" ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"}`}
        />
    );
}
