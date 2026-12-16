import { type MapData, type RoomData } from "@/lib/map";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { PencilLineIcon, TrashIcon } from "lucide-react";
import { useState, type FormEvent } from "react";

export default function RoomList({ mapData, floor, selectedRoom, onSelectRoom, onRenameRoom, onRemoveRoom }: {
    mapData: MapData;
    floor: number;
    selectedRoom: string | null;
    onSelectRoom?: (roomId: string | null) => void;
    onRenameRoom?: (roomId: string, newName: string) => void;
    onRemoveRoom?: (roomId: string) => void;
}) {
    const [renamingRoom, setRenamingRoom] = useState<RoomData | null>(null);
    const [draftName, setDraftName] = useState("");
    const activeFloor = mapData.floors.find((f) => f.level === floor);

    if (!activeFloor) {
        return <div className="p-4 text-gray-500">{floor}階は存在しません。</div>;
    }

    const onRoomClick = (clickedRoom: string) => {
        if (!onSelectRoom) return;

        if (selectedRoom === clickedRoom) {
            // Deselect the room if it's already selected
            onSelectRoom(null);
        } else {
            onSelectRoom(clickedRoom);
        }
    };

    const openRenameDialog = (room: RoomData) => {
        setRenamingRoom(room);
        setDraftName(room.name);
    };

    const handleRenameSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!renamingRoom) return;

        const newName = draftName.trim();
        if (!newName) return;

        onRenameRoom?.(renamingRoom.id, newName);
        setRenamingRoom(null);
    };

    return (
        <>
            <ul className="flex flex-col w-xs">
                {activeFloor.rooms.length === 0 ? (
                    <li className="p-4 text-gray-500">部屋がありません。</li>
                ) : (
                    activeFloor.rooms.map((room) => (
                        <li
                            key={room.id}
                            className={`flex flex-col ${room.id === selectedRoom ? "bg-amber-200" : ""}`}
                            onClick={() => onRoomClick(room.id)}
                        >
                            <div className="py-1 px-2 flex flex-row gap-2 items-center justify-between">
                                {room.name}

                                <div className="flex flex-row gap-2 items-center">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`${room.name}の名前を変更`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            openRenameDialog(room);
                                        }}
                                    >
                                        <PencilLineIcon />
                                    </Button>

                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`${room.name}を削除`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onRemoveRoom?.(room.id);
                                        }}
                                    >
                                        <TrashIcon />
                                    </Button>
                                </div>
                            </div>
                            <Separator orientation="horizontal" />
                        </li>
                    ))
                )}
            </ul>

            <Dialog
                open={renamingRoom !== null}
                onOpenChange={(open) => {
                    if (!open) setRenamingRoom(null);
                }}
            >
                <DialogContent>
                    <form onSubmit={handleRenameSubmit} className="grid gap-4">
                        <DialogHeader>
                            <DialogTitle>部屋の名前を変更</DialogTitle>
                            <DialogDescription>新しい部屋の名前を入力してください。</DialogDescription>
                        </DialogHeader>
                        <FieldGroup>
                            <Field>
                                <Label htmlFor="new-room-name">新しい名前</Label>
                                <Input
                                    id="new-room-name"
                                    name="new-room-name"
                                    value={draftName}
                                    onChange={(e) => setDraftName(e.target.value)}
                                    autoFocus
                                />
                            </Field>
                        </FieldGroup>
                        <DialogFooter>
                            <DialogClose render={<Button variant="outline">キャンセル</Button>} />
                            <Button type="submit" disabled={!draftName.trim()}>
                                変更
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
