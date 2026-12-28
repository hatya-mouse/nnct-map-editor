"use client";

import { useRef, type ChangeEvent } from "react";
import {
    CuboidIcon,
    DownloadIcon,
    EyeIcon,
    EyeOffIcon,
    HandIcon,
    MinusIcon,
    PencilIcon,
    PlusIcon,
    RotateCcwIcon,
    SidebarIcon,
    SquareIcon,
    UploadIcon,
} from "lucide-react";
import type { DrawMode } from "@/components/map/MapCanvas2D";
import MapSizeInputs from "@/components/map/MapSizeInputs";
import { SELECTION_ACTIONS, type SelectionActionId } from "@/components/map/selectionActions";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { TileType } from "@/lib/map";
import { DEFAULT_CELL_PX, MAX_CELL_PX, MAX_FLOOR, MIN_CELL_PX, MIN_FLOOR } from "@/lib/consts";
import ColorPicker from "../ColorPicker";

export interface MapEditorHeaderProps {
    sidebarShown: boolean;
    setSidebarShown: (shown: boolean) => void;
    floor: number;
    onFloorChange: (nextFloor: number) => void;
    selectedColor: string;
    setSelectedColor: (color: string) => void;
    mapWidth: number;
    mapHeight: number;
    onResize: (nextWidth: number, nextHeight: number) => void;
    tool: TileType;
    onToolChange: (nextTool: TileType) => void;
    drawMode: DrawMode;
    onDrawModeChange: (nextMode: DrawMode) => void;
    canCopyOrCut: boolean;
    canPaste: boolean;
    isPasting: boolean;
    onSelectionAction: (action: SelectionActionId) => void;
    showRooms: boolean;
    onToggleShowRooms: () => void;
    cellPx: number;
    onZoomOut: () => void;
    onZoomIn: () => void;
    onZoomReset: () => void;
    onExport: () => void;
    onLoadFile: (file: File) => void;
}

const DRAW_MODE_BUTTONS = [
    { mode: "pen", label: "ペン", Icon: PencilIcon },
    { mode: "rect", label: "四角", Icon: SquareIcon },
    { mode: "move", label: "画面移動", Icon: HandIcon },
    { mode: "room", label: "部屋", Icon: CuboidIcon },
    { mode: "select", label: "選択", Icon: CuboidIcon },
] as const;

export default function MapEditorHeader({
    sidebarShown,
    setSidebarShown,
    selectedColor,
    setSelectedColor,
    floor,
    onFloorChange,
    mapWidth,
    mapHeight,
    onResize,
    tool,
    onToolChange,
    drawMode,
    onDrawModeChange,
    canCopyOrCut,
    canPaste,
    isPasting,
    onSelectionAction,
    showRooms,
    onToggleShowRooms,
    cellPx,
    onZoomOut,
    onZoomIn,
    onZoomReset,
    onExport,
    onLoadFile,
}: MapEditorHeaderProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const zoomPercent = Math.round((cellPx / DEFAULT_CELL_PX) * 100);
    const shouldShowColorPicker = (drawMode === "pen" || drawMode === "rect") && (tool === TileType.Floor || tool === TileType.Wall);

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        onLoadFile(file);
    };

    return (
        <header className="flex flex-col border-b bg-zinc-100">
            <div className="px-2 py-1 flex flex-row flex-wrap items-center gap-2">
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Toggle Sidebar"
                        onClick={() => setSidebarShown(!sidebarShown)}
                    >
                        <SidebarIcon aria-hidden />
                    </Button>

                    <Separator orientation="vertical" className="mx-1 h-5 data-vertical:self-center" />

                    <span className="text-sm font-medium">階数</span>
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Decrement Floor"
                        disabled={floor <= MIN_FLOOR}
                        onClick={() => onFloorChange(floor - 1)}
                    >
                        <MinusIcon aria-hidden />
                    </Button>
                    <span className="w-12 text-center text-sm tabular-nums">
                        {floor >= 0 ? floor + 1 : floor}
                    </span>
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Increment Floor"
                        disabled={floor >= MAX_FLOOR}
                        onClick={() => onFloorChange(floor + 1)}
                    >
                        <PlusIcon aria-hidden />
                    </Button>
                </div>

                <Separator orientation="vertical" className="mx-1 h-5 data-vertical:self-center" />

                <div className="flex items-center gap-2">
                    <MapSizeInputs
                        width={mapWidth}
                        height={mapHeight}
                        onResize={onResize}
                    />
                </div>

                <div className="flex-1" />

                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Zoom out"
                        disabled={cellPx <= MIN_CELL_PX}
                        onClick={onZoomOut}
                    >
                        <MinusIcon aria-hidden />
                    </Button>
                    <span className="w-12 text-center text-sm tabular-nums">
                        {zoomPercent}%
                    </span>
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Zoom in"
                        disabled={cellPx >= MAX_CELL_PX}
                        onClick={onZoomIn}
                    >
                        <PlusIcon aria-hidden />
                    </Button>
                    <Button
                        variant="outline"
                        size="default"
                        disabled={cellPx === DEFAULT_CELL_PX}
                        onClick={onZoomReset}
                    >
                        <RotateCcwIcon aria-hidden data-icon="inline-start" />
                        ズームをリセット
                    </Button>
                </div>

                <Separator orientation="vertical" className="mx-1 h-5 data-vertical:self-center" />

                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="default"
                        aria-label="JSONを書き出す"
                        onClick={onExport}
                    >
                        <DownloadIcon aria-hidden data-icon="inline-start" />
                    </Button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={handleFileChange}
                    />
                    <Button
                        variant="outline"
                        size="default"
                        aria-label="JSONを読み込む"
                        onClick={() => {
                            fileInputRef.current?.click();
                        }}
                    >
                        <UploadIcon aria-hidden data-icon="inline-start" />
                    </Button>
                </div>
            </div>

            <Separator orientation="horizontal" />

            <div className="px-2 py-1 flex flex-row flex-wrap items-center gap-2">
                <select
                    aria-label="タイル種別"
                    value={tool}
                    onChange={(e) => onToolChange(Number(e.target.value) as TileType)}
                >
                    <option value={TileType.Empty}>空白</option>
                    <option value={TileType.Floor}>床</option>
                    <option value={TileType.Wall}>壁</option>
                </select>

                {shouldShowColorPicker && <ColorPicker value={selectedColor} onChange={setSelectedColor} />}

                {DRAW_MODE_BUTTONS.map(({ mode, label, Icon }) => {
                    const isActive = !isPasting && drawMode === mode;
                    return (
                        <Button
                            key={mode}
                            variant={isActive ? "default" : "outline"}
                            size="default"
                            aria-pressed={isActive}
                            onClick={() => onDrawModeChange(mode)}
                        >
                            <Icon aria-hidden data-icon="inline-start" />
                            {label}
                        </Button>
                    );
                })}

                <Separator orientation="vertical" className="mx-1 h-5 data-vertical:self-center" />

                {SELECTION_ACTIONS.map(({ id, label, Icon, shortcut }) => {
                    const disabled = id === "paste" ? !canPaste : !canCopyOrCut;
                    const pressed = id === "paste" ? isPasting : undefined;
                    return (
                        <Button
                            key={id}
                            variant={pressed ? "default" : "outline"}
                            size="default"
                            title={`${label} (${shortcut.display})`}
                            aria-pressed={pressed}
                            disabled={disabled}
                            onClick={() => onSelectionAction(id)}
                        >
                            <Icon aria-hidden data-icon="inline-start" />
                            {label}
                        </Button>
                    );
                })}

                <Separator orientation="vertical" className="mx-1 h-5 data-vertical:self-center" />

                <Button
                    variant={showRooms ? "default" : "outline"}
                    size="default"
                    aria-pressed={showRooms}
                    onClick={onToggleShowRooms}
                >
                    {showRooms ? (
                        <EyeIcon aria-hidden data-icon="inline-start" />
                    ) : (
                        <EyeOffIcon aria-hidden data-icon="inline-start" />
                    )}
                    部屋を表示
                </Button>
            </div>
        </header>
    );
}
