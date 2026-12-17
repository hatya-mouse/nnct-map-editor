import { FloorData, TileType } from "@/lib/map";


export default function drawTiles(ctx: CanvasRenderingContext2D, floor: FloorData, w: number, h: number, cellPx: number, emptyColor: string) {
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const tileIndex = y * w + x;
            const tile = floor.tiles[tileIndex];
            const tileColor = floor.tileColors[tileIndex] ?? emptyColor;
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
}