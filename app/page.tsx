"use client";

import { useState } from "react";
import MapCanvas2D from "./map/MapCanvas2D";
import { TileType, MapData, setTile } from "./map/map";
import {
    NumberInput,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
    NumberInputInput,
} from "@/components/ui/number-input";

export default function Home() {
    const [floor, setFloor] = useState<number>(1);
    const [tool, setTool] = useState<TileType>(TileType.Floor);

    const [map, setMap] = useState<MapData>({
        floors: [{
            level: 1,
            w: 16,
            h: 16,
            tiles: Array(16 * 16).fill(TileType.Empty),
            props: [],
            rooms: [],
        }]
    });

    const addItem = (x: number, y: number) => {
        const floorIndex = map.floors.findIndex(f => f.level === floor);
        const floorData = map.floors.splice(floorIndex, 1);
        if (floorData.length < 1) return;

        console.log(tool);

        setMap({ ...map, floors: [...map.floors, setTile(floorData[0], x, y, tool)] });
    };

    return (
        <main className="w-screen h-screen flex flex-col gap-0">
            <header className="h-12 px-2 py-1 flex flex-row gap-0 items-center">
                <NumberInput
                    className="w-full max-w-48"
                    value={floor}
                    onValueChange={({ value }) => setFloor(parseInt(value))}
                >
                    <NumberInputGroup>
                        <NumberInputDecrement />
                        <NumberInputInput />
                        <NumberInputIncrement />
                    </NumberInputGroup>
                </NumberInput>

                <select
                    value={tool}
                    onChange={(e) => setTool(Number(e.target.value) as TileType)}
                >
                    <option value={TileType.Empty}>空白</option>
                    <option value={TileType.Floor}>床</option>
                    <option value={TileType.Wall}>壁</option>
                </select>
            </header>

            <MapCanvas2D
                mapData={map}
                level={floor}
                onPaint={addItem}
            />
        </main>
    );
}
