import { useMemo } from "react";
import { MapItem, toCanvasCoord } from "./map";

export default function Wall2D({ item }: { item: MapItem & { type: "wall" } }) {
    const canvasPos = useMemo(() => {
        return item.pos.map(toCanvasCoord);
    }, [item.pos]);

    return (
        <svg className="absolute" style={{ left: 0, top: 0, width: "100%", height: "100%" }}>
            <polyline
                points={canvasPos.map((p) => `${p.x},${p.y}`).join(" ")}
                fill="none"
                stroke="black"
                strokeWidth={4}
            />
        </svg>
    );
}
