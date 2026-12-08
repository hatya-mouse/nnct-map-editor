import { useMemo } from "react";
import { MapItem, toCanvasCoord } from "./map";

export default function Wall2D({
    item,
    dimmed = false,
}: {
    item: MapItem & { type: "wall" };
    dimmed: boolean;
}) {
    const canvasPos = useMemo(() => {
        return item.pos.map(toCanvasCoord);
    }, [item.pos]);

    return (
        <svg
            className={`pointer-events-none absolute ${dimmed && "opacity-50"}`}
            style={{ left: 0, top: 0, width: "100%", height: "100%" }}
        >
            <polyline
                points={canvasPos.map((p) => `${p.x},${p.y}`).join(" ")}
                fill="none"
                stroke="black"
                strokeWidth={4}
            />
        </svg>
    );
}
