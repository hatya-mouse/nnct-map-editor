"use client";

import { MapData, TileType } from "@/lib/map";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useState } from "react";
import { loadMapFromJson } from "@/lib/serialization";
import PreviewHeader from "@/components/preview/PreviewHeader";

const WALL_TILE_SIZE: [number, number, number] = [0.25, 3, 0.25];
const FLOOR_TILE_SIZE: [number, number, number] = [0.25, 0.1, 0.25];
const ERROR_PINK = "#fc0fc0";

export default function PreviewPage() {
    const [map, setMap] = useState<MapData | null>(null);
    const [floor, setFloor] = useState<number>(0);

    const handleLoadFile = async (file: File) => {
        try {
            const loaded = await loadMapFromJson(file);
            const nextFloor = loaded.floors.some((f) => f.level === floor)
                ? floor
                : loaded.floors.some((f) => f.level === 0)
                    ? 0
                    : loaded.floors[0].level;
            setMap(loaded);
            setFloor(nextFloor);
        } catch (error) {
            const message = error instanceof Error ? error.message : "マップの読み込みに失敗しました。";
            window.alert(`JSONの読み込みに失敗しました: ${message}`);
        }
    };

    const allowedFloors = map?.floors.map((f) => f.level) ?? [];

    if (!map) {
        return (
            <div className="w-screen h-screen flex flex-col">
                <PreviewHeader onLoadFile={handleLoadFile} />
                <div className="flex items-center justify-center">
                    <p>No map data found</p>
                </div>
            </div>
        );
    }

    const floorData = map.floors[floor];

    return (
        <div className="w-screen h-screen flex flex-col">
            <PreviewHeader floor={floor} allowedFloors={allowedFloors} onFloorChange={setFloor} onLoadFile={handleLoadFile} />

            <Canvas className="flex-1 overflow-auto min-h-0" camera={{ position: [5, 5, 5], fov: 50 }}>
                <ambientLight intensity={0.6} />
                <directionalLight position={[10, 10, 5]} intensity={1} />

                {floorData.tiles.map((tile, index) => tileMesh(tile, index, map.w, floorData.tileColors[index]))}

                <gridHelper args={[10, 10]} />
                <OrbitControls />
            </Canvas>
        </div>
    );
}

function tileMesh(tile: TileType, index: number, width: number, color: string | null) {
    switch (tile) {
        case TileType.Empty:
            return null;
        case TileType.Wall:
            return (
                <mesh key={index} position={tilePosition(index, width, WALL_TILE_SIZE[1])} >
                    <boxGeometry args={WALL_TILE_SIZE} />
                    <meshStandardMaterial color={color ?? ERROR_PINK} />
                </mesh>
            );
        case TileType.Floor:
            return (
                <mesh key={index} position={tilePosition(index, width, FLOOR_TILE_SIZE[1])} >
                    <boxGeometry args={FLOOR_TILE_SIZE} />
                    <meshStandardMaterial color={color ?? ERROR_PINK} />
                </mesh>
            );
    }
}

function tilePosition(index: number, width: number, meshHeight: number): [number, number, number] {
    const x = (index % width) * 0.25;
    const z = Math.floor(index / width) * 0.25;
    return [x, meshHeight * 0.5, z];
}