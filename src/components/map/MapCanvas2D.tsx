import { useEffect, useRef, useState } from "react";
import { MapData, TileType } from "@/lib/map";

export type DrawMode = "pen" | "rect" | "move" | "room";

interface CellCoord {
    x: number;
    y: number;
}

const TILE_COLORS: Record<TileType, string> = {
    [TileType.Empty]: "#1e1e1e",
    [TileType.Floor]: "#d4d4d8",
    [TileType.Wall]: "#3f3f46",
};

export default function MapCanvas2D({
    mapData,
    level = 0,
    cellPx = 16,
    drawMode = "pen",
    activeTile = TileType.Floor,
    onPaint = () => { },
    onPaintRect = () => { },
}: {
    mapData: MapData;
    level?: number;
    cellPx?: number;
    drawMode?: DrawMode;
    activeTile?: TileType;
    onPaint?: (x: number, y: number) => void;
    onPaintRect?: (x1: number, y1: number, x2: number, y2: number) => void;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawingRef = useRef(false);
    const lastCellRef = useRef<CellCoord | null>(null);
    const rectDragRef = useRef<{ start: CellCoord; end: CellCoord } | null>(null);
    const [rectPreview, setRectPreview] = useState<{ start: CellCoord; end: CellCoord } | null>(null);

    const floor = mapData.floors.find((f) => f.level === level) ?? mapData.floors[0];
    const activeRectPreview = drawMode === "rect" || drawMode === "room" ? rectPreview : null;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !floor) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let y = 0; y < mapData.h; y++) {
            for (let x = 0; x < mapData.w; x++) {
                const tile = floor.tiles[y * mapData.w + x] ?? TileType.Empty;
                ctx.fillStyle = TILE_COLORS[tile];
                ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
            }
        }

        if (activeRectPreview) {
            const minX = Math.min(activeRectPreview.start.x, activeRectPreview.end.x);
            const maxX = Math.max(activeRectPreview.start.x, activeRectPreview.end.x);
            const minY = Math.min(activeRectPreview.start.y, activeRectPreview.end.y);
            const maxY = Math.max(activeRectPreview.start.y, activeRectPreview.end.y);

            ctx.save();
            ctx.globalAlpha = 0.65;
            ctx.fillStyle = TILE_COLORS[activeTile];
            ctx.fillRect(
                minX * cellPx,
                minY * cellPx,
                (maxX - minX + 1) * cellPx,
                (maxY - minY + 1) * cellPx,
            );
            ctx.restore();
        }

        for (let x = 0; x <= mapData.w; x++) {
            if (x % 4 === 0) {
                ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
                ctx.lineWidth = 2;
            } else {
                ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
                ctx.lineWidth = 1;
            }
            ctx.beginPath();
            ctx.moveTo(x * cellPx, 0);
            ctx.lineTo(x * cellPx, mapData.h * cellPx);
            ctx.stroke();
        }

        for (let y = 0; y <= mapData.h; y++) {
            if (y % 4 === 0) {
                ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
                ctx.lineWidth = 2;
            } else {
                ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
                ctx.lineWidth = 1;
            }
            ctx.beginPath();
            ctx.moveTo(0, y * cellPx);
            ctx.lineTo(mapData.w * cellPx, y * cellPx);
            ctx.stroke();
        }

        if (activeRectPreview) {
            const minX = Math.min(activeRectPreview.start.x, activeRectPreview.end.x);
            const maxX = Math.max(activeRectPreview.start.x, activeRectPreview.end.x);
            const minY = Math.min(activeRectPreview.start.y, activeRectPreview.end.y);
            const maxY = Math.max(activeRectPreview.start.y, activeRectPreview.end.y);

            ctx.save();
            ctx.strokeStyle = "#3b82f6";
            ctx.lineWidth = 2;
            ctx.font = "14px sans-serif";
            ctx.fillStyle = "#ffffff";
            ctx.strokeRect(
                minX * cellPx + 1,
                minY * cellPx + 1,
                (maxX - minX + 1) * cellPx - 2,
                (maxY - minY + 1) * cellPx - 2,
            );
            ctx.fillText(
                `${(maxX - minX) * 0.25 + 0.25}m x ${(maxY - minY) * 0.25 + 0.25}m`,
                minX * cellPx + 4,
                (maxY + 1) * cellPx - 4,
            );
            ctx.restore();
        }
    }, [floor, mapData.w, mapData.h, cellPx, activeRectPreview, activeTile]);

    if (!floor) return null;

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

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        // Do not accept right-clicks or other buttons
        if (e.button !== 0 || drawMode === "move") return;

        if (drawMode === "rect" || drawMode === "room") {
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
        if (drawMode === "rect" || drawMode === "room") {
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

    const finishDrawing = () => {
        if (rectDragRef.current) {
            const { start, end } = rectDragRef.current;
            rectDragRef.current = null;
            setRectPreview(null);
            onPaintRect(start.x, start.y, end.x, end.y);
        }
        isDrawingRef.current = false;
        lastCellRef.current = null;
    };

    const cancelDrawing = () => {
        isDrawingRef.current = false;
        lastCellRef.current = null;
        rectDragRef.current = null;
        setRectPreview(null);
    };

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
            className={`block touch-none border border-zinc-700 ${drawMode === "move" ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"}`}
        />
    );
}
