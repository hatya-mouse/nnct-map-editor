"use client";

import { useState } from "react";
import MapCanvas2D from "./map/MapCanvas2D";
import { Coord, MapItem } from "./map/map";
import {
    NumberInput,
    NumberInputDecrement,
    NumberInputGroup,
    NumberInputIncrement,
    NumberInputInput,
} from "@/components/ui/number-input";

type Tool = "point" | "wall" | "stairs";

export default function Home() {
    const [newId, setNewId] = useState<number>(0);
    const [items, setItems] = useState<MapItem[]>([]);
    const [floor, setFloor] = useState<number>(1);
    const [tool, setTool] = useState<Tool>("point");

    const [wallPos, setWallPos] = useState<Coord[]>([]);

    const addItem = (pos: Coord) => {
        switch (tool) {
            case "point":
                const newPoint: MapItem = {
                    type: "point",
                    id: `point-${newId}`,
                    label: `Point ${newId}`,
                    pos,
                };
                setItems([...items, newPoint]);
                break;
            case "wall":
                setWallPos([...wallPos, pos]);
                break;
            default:
                break;
        }

        setNewId(newId + 1);
    };

    const finalizeWall = () => {
        if (wallPos.length > 1) {
            const newWall: MapItem = {
                type: "wall",
                id: `wall-${newId}`,
                pos: wallPos,
            };
            setItems([...items, newWall]);
            setNewId(newId + 1);
        }
        setWallPos([]);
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
                    onChange={(e) => setTool(e.target.value as Tool)}
                >
                    <option value="point">Point</option>
                    <option value="wall">Wall</option>
                </select>

                <button onClick={finalizeWall}>Finalize Wall</button>
            </header>

            <MapCanvas2D items={items} onClick={addItem} />
        </main>
    );
}
