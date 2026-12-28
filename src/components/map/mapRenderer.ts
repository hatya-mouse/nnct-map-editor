import { type FloorData, type RoomData, TileType } from "@/lib/map";
import type { SelectionRect, TileClipboard } from "@/lib/selection";

export const EMPTY_COLOR = "#1e1e1e";

const ROOM_STYLES = [
    { fill: "rgba(59, 130, 246, 0.22)", stroke: "rgba(37, 99, 235, 0.9)" },
    { fill: "rgba(16, 185, 129, 0.22)", stroke: "rgba(5, 150, 105, 0.9)" },
    { fill: "rgba(245, 158, 11, 0.22)", stroke: "rgba(217, 119, 6, 0.9)" },
    { fill: "rgba(168, 85, 247, 0.22)", stroke: "rgba(147, 51, 234, 0.9)" },
    { fill: "rgba(244, 63, 94, 0.22)", stroke: "rgba(225, 29, 72, 0.9)" },
    { fill: "rgba(6, 182, 212, 0.22)", stroke: "rgba(8, 145, 178, 0.9)" },
] as const;

function drawWallStroke(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    cellPx: number,
) {
    if (cellPx < 8) return;
    // Draw stroke for wall tiles to distinguish them from floor tiles
    const lineWidth = Math.max(2, Math.floor(cellPx * 0.15));
    ctx.strokeStyle = "rgba(0, 0, 0, 0.3)";
    ctx.lineWidth = lineWidth;
    // Shrink the rect by lineWidth to avoid overlapping with neighboring tiles
    ctx.strokeRect(
        x * cellPx + lineWidth * 0.5,
        y * cellPx + lineWidth * 0.5,
        cellPx - lineWidth,
        cellPx - lineWidth,
    );
}

export function drawTiles(
    ctx: CanvasRenderingContext2D,
    floor: FloorData,
    w: number,
    h: number,
    cellPx: number,
    emptyColor: string = EMPTY_COLOR,
) {
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const tileIndex = y * w + x;
            const tile = floor.tiles[tileIndex];
            const tileColor = floor.tileColors[tileIndex] ?? emptyColor;
            ctx.fillStyle = tileColor;
            ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);

            if (tile === TileType.Wall) {
                drawWallStroke(ctx, x, y, cellPx);
            }
        }
    }
}

export function drawClipboardPreview(
    ctx: CanvasRenderingContext2D,
    clipboard: TileClipboard,
    originX: number,
    originY: number,
    mapW: number,
    mapH: number,
    cellPx: number,
    emptyColor: string = EMPTY_COLOR,
) {
    ctx.save();
    ctx.globalAlpha = 0.7;

    for (let dy = 0; dy < clipboard.h; dy++) {
        const ty = originY + dy;
        if (ty < 0 || ty >= mapH) continue;

        for (let dx = 0; dx < clipboard.w; dx++) {
            const tx = originX + dx;
            if (tx < 0 || tx >= mapW) continue;

            const idx = dy * clipboard.w + dx;
            const tile = clipboard.tiles[idx] ?? TileType.Empty;
            const tileColor = tile === TileType.Empty ? emptyColor : (clipboard.tileColors[idx] ?? emptyColor);
            ctx.fillStyle = tileColor;
            ctx.fillRect(tx * cellPx, ty * cellPx, cellPx, cellPx);

            if (tile === TileType.Wall) {
                drawWallStroke(ctx, tx, ty, cellPx);
            }
        }
    }

    ctx.restore();
}

export function drawRectFillPreview(
    ctx: CanvasRenderingContext2D,
    rect: SelectionRect,
    cellPx: number,
    activeTile: TileType,
    activeColor: string,
    emptyColor: string = EMPTY_COLOR,
) {
    ctx.save();
    ctx.globalAlpha = 0.65;
    // Use activeColor for the preview fill, but use emptyColor if the active tile is empty
    ctx.fillStyle = activeTile === TileType.Empty ? emptyColor : activeColor;
    ctx.fillRect(
        rect.x * cellPx,
        rect.y * cellPx,
        rect.w * cellPx,
        rect.h * cellPx,
    );
    ctx.restore();
}

export function drawGrid(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    cellPx: number,
) {
    for (let x = 0; x <= w; x++) {
        if (x % 4 === 0) {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
            ctx.lineWidth = 2;
        } else {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
            ctx.lineWidth = 1;
        }
        ctx.beginPath();
        ctx.moveTo(x * cellPx, 0);
        ctx.lineTo(x * cellPx, h * cellPx);
        ctx.stroke();
    }

    for (let y = 0; y <= h; y++) {
        if (y % 4 === 0) {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
            ctx.lineWidth = 2;
        } else {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
            ctx.lineWidth = 1;
        }
        ctx.beginPath();
        ctx.moveTo(0, y * cellPx);
        ctx.lineTo(w * cellPx, y * cellPx);
        ctx.stroke();
    }
}

export function drawRoom(
    ctx: CanvasRenderingContext2D,
    room: RoomData,
    cellPx: number,
    styleIndex: number,
) {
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

export function drawRooms(
    ctx: CanvasRenderingContext2D,
    rooms: RoomData[],
    cellPx: number,
    selectedRoom: string | null,
) {
    if (rooms.length === 0) return;
    if (selectedRoom) {
        const room = rooms.find((item) => item.id === selectedRoom);
        if (room) {
            drawRoom(ctx, room, cellPx, 0);
        }
        return;
    }

    for (let i = 0; i < rooms.length; i++) {
        drawRoom(ctx, rooms[i], cellPx, i);
    }
}

export function drawRectOutline(
    ctx: CanvasRenderingContext2D,
    rect: SelectionRect,
    cellPx: number,
) {
    ctx.save();
    ctx.strokeStyle = "#3b82f6";
    ctx.lineWidth = 2;
    ctx.font = "14px sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.strokeRect(
        rect.x * cellPx + 1,
        rect.y * cellPx + 1,
        rect.w * cellPx - 2,
        rect.h * cellPx - 2,
    );
    ctx.fillText(
        `${rect.w * 0.25}m x ${rect.h * 0.25}m`,
        rect.x * cellPx + 4,
        (rect.y + rect.h) * cellPx - 4,
    );
    ctx.restore();
}

export default drawTiles;
