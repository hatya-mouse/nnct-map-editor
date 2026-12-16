import { MapData } from "@/lib/map";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldGroup } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { PencilLineIcon, TrashIcon } from "lucide-react";
import { useState } from "react";

export default function RoomList({ mapData, floor, selectedRoom, onSelectRoom, onRenameRoom, onRemoveRoom }: {
    mapData: MapData;
    floor: number;
    selectedRoom: string | null
    onSelectRoom?: (roomId: string | null) => void;
    onRenameRoom?: (roomId: string, newName: string) => void;
    onRemoveRoom?: (roomId: string) => void;
}) {
    const [isRenaming, setIsRenaming] = useState(false);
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

    const handleRenameRoom = (roomId: string) => {
        const inputElement = document.getElementById("new-room-name") as HTMLInputElement;
        const newName = inputElement.value.trim();
        if (!newName) return;

        if (!onRenameRoom) return;
        onRenameRoom(roomId, newName);

        setIsRenaming(false);
    };

    return (
        <li className="flex flex-col w-xs">
            {activeFloor.rooms.length === 0 ? (
                <div className="p-4 text-gray-500">部屋がありません。</div>
            ) : (
                activeFloor.rooms.map((room) => (
                    <ul key={room.id} className={`flex flex-col ${room.id === selectedRoom ? "bg-amber-200" : ""}`} onClick={() => onRoomClick(room.id)}>
                        <div className="py-1 px-2 flex flex-row gap-2 items-center justify-between">
                            {room.name}

                            <div className="flex flex-row gap-2 items-center">
                                {/* Rename Button */}
                                <Dialog open={isRenaming} onOpenChange={setIsRenaming}>
                                    <form>
                                        <DialogTrigger render={
                                            <Button variant="ghost" size="icon">
                                                <PencilLineIcon />
                                            </Button>
                                        } />

                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>部屋の名前を変更</DialogTitle>
                                                <DialogDescription>新しい部屋の名前を入力してください。</DialogDescription>
                                            </DialogHeader>
                                            <FieldGroup>
                                                <Field>
                                                    <Label>新しい名前</Label>
                                                    <Input id="new-room-name" name="new-room-name" defaultValue={room.name} />
                                                </Field>
                                            </FieldGroup>
                                            <DialogFooter>
                                                <DialogClose render={<Button variant="outline">キャンセル</Button>} />
                                                <Button type="submit" onClick={(e) => {
                                                    e.preventDefault();
                                                    handleRenameRoom(room.id);
                                                }}>
                                                    変更
                                                </Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </form>
                                </Dialog>

                                <Button variant="ghost" size="icon" onClick={() => {
                                    if (!onRemoveRoom) return;
                                    onRemoveRoom(room.id);
                                }}>
                                    <TrashIcon />
                                </Button>
                            </div>
                        </div>
                        <Separator orientation="horizontal" />
                    </ul>
                ))
            )}
        </li>
    );
}
