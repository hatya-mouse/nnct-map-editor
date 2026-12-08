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

    const [newWall, setNewWall] = useState<{ type: "wall"; id: string; pos: Coord[] } | undefined>(undefined);

    const generateId = () => {
        const id = newId;
        setNewId(newId + 1);
        return id;
    };

    const addItem = (pos: Coord) => {
        switch (tool) {
            case "point":
                const id = generateId();
                const newPoint: MapItem = {
                    type: "point",
                    id: `point-${id}`,
                    label: `Point ${id}`,
                    pos,
                };
                setItems([...items, newPoint]);
                break;
            case "wall":
                if (newWall === undefined) {
                    const id = generateId();
                    setNewWall({ type: "wall", id: `wall-${id}`, pos: [pos] });
                } else {
                    console.log("newWall is not undefined");
                    setNewWall({ ...newWall, pos: [...newWall.pos, pos] });
                }
                break;
            default:
                break;
        }
    };

    const finalizeWall = () => {
        if (newWall && newWall.pos.length > 1) {
            setItems([...items, newWall]);
        }
        setNewWall(undefined);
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

            <MapCanvas2D items={items} onClick={addItem} ghostItem={newWall} />
        </main>
    );
}
