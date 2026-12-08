import { MapItem } from "./map";
import Point2D from "./Point2D";
import Wall2D from "./Wall2D";

export default function MapItem2D({
    item,
    dimmed = false,
}: {
    item: MapItem;
    dimmed: boolean;
}) {
    switch (item.type) {
        case "point":
            return <Point2D item={item} dimmed={dimmed} />;
        case "wall":
            return <Wall2D item={item} dimmed={dimmed} />;
        default:
            return null;
    }
}
