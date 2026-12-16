import { useEffect, useRef, useState } from "react";
import { MapData, type RoomData, TileType } from "@/lib/map";

export type DrawMode = "pen" | "rect" | "move" | "room";

interface CellCoord {
    x: number;
    y: number;
}

const EMPTY_COLOR = "#1e1e1e";

const ROOM_STYLES = [
    { fill: "rgba(59, 130, 246, 0.22)", stroke: "rgba(37, 99, 235, 0.9)" },
    { fill: "rgba(16, 185, 129, 0.22)", stroke: "rgba(5, 150, 105, 0.9)" },
    { fill: "rgba(245, 158, 11, 0.22)", stroke: "rgba(217, 119, 6, 0.9)" },
    { fill: "rgba(168, 85, 247, 0.22)", stroke: "rgba(147, 51, 234, 0.9)" },
    { fill: "rgba(244, 63, 94, 0.22)", stroke: "rgba(225, 29, 72, 0.9)" },
    { fill: "rgba(6, 182, 212, 0.22)", stroke: "rgba(8, 145, 178, 0.9)" },
] as const;

// MARK: Room rendering

function drawRoom(ctx: CanvasRenderingContext2D, room: RoomData, cellPx: number, styleIndex: number) {
    const style = ROOM_STYLES[styleIndex % ROOM_STYLES.length];
    const rx = room.x * cellPx;
    const ry = room.y * cellPx;
    const rw = room.w * cellPx;
    const rh = room.h * cellPx;

    ctx.save();
    ctx.fillStyle = style.fill;
    ctx.fillRect(rx, ry, rw, rh);

    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, Math.max(0, rw - 2), Math.max(0, rh - 2));

    const label = room.name.trim();
    if (label && rw >= 20 && rh >= 14) {
        ctx.beginPath();
        ctx.rect(rx + 2, ry + 2, Math.max(0, rw - 4), Math.max(0, rh - 4));
        ctx.clip();

        const fontSize = Math.max(10, Math.min(14, Math.floor(Math.min(rw, rh) * 0.35)));
        ctx.font = `600 ${fontSize}px sans-serif`;
        const paddingX = 6;
        const paddingY = 3;
        const textWidth = ctx.measureText(label).width;
        const maxPillW = Math.max(0, rw - 6);
        const fitsCentered = textWidth + paddingX * 2 <= maxPillW;
        const pillW = fitsCentered ? textWidth + paddingX * 2 : maxPillW;
        const pillH = Math.min(rh - 6, fontSize + paddingY * 2);
        const cx = rx + rw / 2;
        const cy = ry + rh / 2;
        const pillX = fitsCentered ? cx - pillW / 2 : rx + 3;
        const pillY = cy - pillH / 2;

        ctx.fillStyle = "rgba(24, 24, 27, 0.78)";
        ctx.fillRect(pillX, pillY, pillW, pillH);

        ctx.fillStyle = "#ffffff";
        ctx.textBaseline = "middle";
        if (fitsCentered) {
            ctx.textAlign = "center";
            ctx.fillText(label, cx, cy);
        } else {
            ctx.textAlign = "left";
            ctx.fillText(label, pillX + 3, cy);
        }
    }

    ctx.restore();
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
    onPaint = () => { },
    onPaintRect = () => { },
}: {
    mapData: MapData;
    level?: number;
    cellPx?: number;
    drawMode?: DrawMode;
    activeTile?: TileType;
    activeColor?: string;
    showRooms?: boolean;
    selectedRoom?: string | null;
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

    // MARK: Canvas rendering
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !floor) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw the tiles
        for (let y = 0; y < mapData.h; y++) {
            for (let x = 0; x < mapData.w; x++) {
                const tileIndex = y * mapData.w + x;
                const tile = floor.tiles[tileIndex];
                const tileColor = floor.tileColors[tileIndex] ?? EMPTY_COLOR;
                ctx.fillStyle = tileColor;
                ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);

                if (tile === TileType.Wall && cellPx >= 8) {
                    // Draw stroke for wall tiles to distinguish them from floor tiles
                    const lineWidth = Math.max(2, Math.floor(cellPx * 0.15));
                    ctx.strokeStyle = "rgba(0, 0, 0, 0.3)";
                    ctx.lineWidth = lineWidth;
                    // Shrink the rect by lineWidth to avoid overlapping with neighboring tiles
                    ctx.strokeRect(
                        x * cellPx + lineWidth * 0.5,
                        y * cellPx + lineWidth * 0.5,
                        cellPx - lineWidth,
                        cellPx - lineWidth
                    );
                }
            }
        }

        // Draw the rect preview when in rect or room mode
        if (activeRectPreview) {
            const minX = Math.min(activeRectPreview.start.x, activeRectPreview.end.x);
            const maxX = Math.max(activeRectPreview.start.x, activeRectPreview.end.x);
            const minY = Math.min(activeRectPreview.start.y, activeRectPreview.end.y);
            const maxY = Math.max(activeRectPreview.start.y, activeRectPreview.end.y);

            ctx.save();
            ctx.globalAlpha = 0.65;
            // Use activeColor for the preview fill, but use EMPTY_COLOR if the active tile is empty
            ctx.fillStyle = activeTile === TileType.Empty ? EMPTY_COLOR : activeColor;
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

        if (showRooms && floor.rooms.length > 0) {
            if (selectedRoom) {
                const room = floor.rooms.find((room) => room.id === selectedRoom);
                if (room) {
                    drawRoom(ctx, room, cellPx, 0);
                }
            } else {
                for (let i = 0; i < floor.rooms.length; i++) {
                    drawRoom(ctx, floor.rooms[i], cellPx, i);
                }
            }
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
    }, [floor, selectedRoom, mapData.w, mapData.h, cellPx, activeRectPreview, activeTile, showRooms]);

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
            className={`block touch-none border border-zinc-700 ${drawMode === "move" ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"}`}
        />
    );
}
