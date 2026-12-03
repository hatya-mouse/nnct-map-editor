import { MapItem } from "./map";
import Point2D from "./Point2D";
import Wall2D from "./Wall2D";

export default function MapItem2D({ item }: { item: MapItem }) {
    switch (item.type) {
        case "point":
            return <Point2D item={item} />;
        case "wall":
            return <Wall2D item={item} />;
        default:
            return null;
    }
}
