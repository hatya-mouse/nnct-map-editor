import { useEffect, useRef } from "react";
import { MapData, TileType } from "./map";

const TILE_COLORS: Record<TileType, string> = {
    [TileType.Empty]: "#1e1e1e",
    [TileType.Floor]: "#d4d4d8",
    [TileType.Wall]: "#3f3f46",
};

export default function MapCanvas2D({
    mapData,
    level = 1,
    cellPx = 16,
    onPaint = () => { },
}: {
    mapData: MapData;
    level?: number;
    cellPx?: number;
    onPaint?: (x: number, z: number) => void;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawingRef = useRef(false);
    const lastCellRef = useRef<{ x: number; z: number } | null>(null);

    const floor = mapData.floors.find((f) => f.level === level) ?? mapData.floors[0];

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !floor) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let z = 0; z < floor.h; z++) {
            for (let x = 0; x < floor.w; x++) {
                const tile = floor.tiles[z * floor.w + x] ?? TileType.Empty;
                ctx.fillStyle = TILE_COLORS[tile];
                ctx.fillRect(x * cellPx, z * cellPx, cellPx, cellPx);
            }
        }

        ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= floor.w; x++) {
            ctx.moveTo(x * cellPx, 0);
            ctx.lineTo(x * cellPx, floor.h * cellPx);
        }
        for (let z = 0; z <= floor.h; z++) {
            ctx.moveTo(0, z * cellPx);
            ctx.lineTo(floor.w * cellPx, z * cellPx);
        }
        ctx.stroke();
    }, [floor, cellPx]);

    if (!floor) return null;

    const emitCell = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const scaleX = e.currentTarget.width / rect.width;
        const scaleY = e.currentTarget.height / rect.height;

        const x = Math.floor(((e.clientX - rect.left) * scaleX) / cellPx);
        const z = Math.floor(((e.clientY - rect.top) * scaleY) / cellPx);

        if (x < 0 || x >= floor.w || z < 0 || z >= floor.h) return;
        if (lastCellRef.current?.x === x && lastCellRef.current?.z === z) return;

        lastCellRef.current = { x, z };
        onPaint(x, z);
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        // Do not accept right-clicks or other buttons
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        isDrawingRef.current = true;
        emitCell(e);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!isDrawingRef.current) return;
        emitCell(e);
    };

    const stopDrawing = () => {
        isDrawingRef.current = false;
        lastCellRef.current = null;
    };

    return (
        <canvas
            ref={canvasRef}
            width={floor.w * cellPx}
            height={floor.h * cellPx}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={stopDrawing}
            onPointerCancel={stopDrawing}
            className="block cursor-crosshair touch-none border border-zinc-700"
        />
    );
}
