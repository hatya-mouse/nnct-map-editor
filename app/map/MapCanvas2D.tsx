import { useRef } from "react";
import MapItem2D from "./MapItem2D";
import { Coord, MapItem, toMapCoord } from "./map";

export default function MapCanvas2D({
    items,
    onClick,
    ghostItem,
}: {
    items: MapItem[];
    onClick?: (coord: Coord) => void;
    ghostItem?: MapItem | undefined;
}) {
    const mapRef = useRef<HTMLDivElement>(null);

    const getMapCoord = (e: React.PointerEvent) => {
        const rect = mapRef.current!.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
    };

    return (
        <div className="w-full h-full overflow-auto">
            <div
                className="min-w-full min-h-full relative"
                ref={mapRef}
                onPointerDown={(e) => {
                    if (onClick && e.target === mapRef.current) {
                        onClick(toMapCoord(getMapCoord(e)));
                    }
                }}
            >
                {items.map((item) => (
                    <MapItem2D key={item.id} item={item} />
                ))}

                {ghostItem && (
                    <MapItem2D key={ghostItem.id} item={ghostItem} dimmed />
                )}
            </div>
        </div>
    );
}
