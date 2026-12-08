import { useMemo } from "react";
import { MapItem, toCanvasCoord } from "./map";

const radius = 12;

export default function Point2D({
    item,
    dimmed = false,
}: {
    item: MapItem & { type: "point" };
    dimmed: boolean;
}) {
    const canvasPos = useMemo(() => {
        return toCanvasCoord(item.pos);
    }, [item.pos]);

    return (
        <svg
            className={`pointer-events-none absolute ${dimmed && "opacity-50"}`}
            width={radius * 2}
            height={radius * 2}
            style={{
                left: `${canvasPos.x - radius}px`,
                top: `${canvasPos.y - radius}px`,
            }}
        >
            <circle cx={radius} cy={radius} r={radius} fill="royalblue" />
        </svg>
    );
}
