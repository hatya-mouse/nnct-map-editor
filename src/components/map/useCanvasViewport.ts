import { useLayoutEffect, useRef, useState, type PointerEvent, type WheelEvent } from "react";
import { DEFAULT_CELL_PX, MAX_CELL_PX, MIN_CELL_PX, ZOOM_STEP_FACTOR } from "@/lib/consts";

/// Manages zoom level, anchored wheel zooming, and pointer panning for the 2D map viewport.
export function useCanvasViewport({ isMoveMode }: { isMoveMode: boolean }) {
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

    const handlePanStart = (event: PointerEvent<HTMLDivElement>) => {
        const isPanButton = event.button === 1 || (isMoveMode && event.button === 0);
        if (!isPanButton) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        panRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    };

    const handlePanMove = (event: PointerEvent<HTMLDivElement>) => {
        const pan = panRef.current;
        if (!pan || pan.pointerId !== event.pointerId) return;

        event.currentTarget.scrollLeft -= event.clientX - pan.x;
        event.currentTarget.scrollTop -= event.clientY - pan.y;
        panRef.current = { ...pan, x: event.clientX, y: event.clientY };
    };

    const stopPanning = () => {
        panRef.current = null;
    };

    return {
        cellPx,
        viewportRef,
        zoomOut: () => zoomTo(Math.round(cellPx / ZOOM_STEP_FACTOR)),
        zoomIn: () => zoomTo(Math.round(cellPx * ZOOM_STEP_FACTOR)),
        zoomReset: () => zoomTo(DEFAULT_CELL_PX),
        handleWheel,
        handlePanStart,
        handlePanMove,
        stopPanning,
    };
}
