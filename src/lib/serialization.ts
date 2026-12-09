import { type MapData, } from "@/lib/map";

export function saveMapToJson(map: MapData) {
    const json = JSON.stringify(map, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "map.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
