import { MapData } from "@/lib/map";
import { Separator } from "@/components/ui/separator";

export default function RoomList({ mapData, floor, selectedRoom, onRoomSelect }: {
    mapData: MapData;
    floor: number;
    selectedRoom: string | null
    onRoomSelect: (roomId: string | null) => void;
}) {
    const activeFloor = mapData.floors.find((f) => f.level === floor);

    if (!activeFloor) {
        return <div className="p-4 text-gray-500">{floor}階は存在しません。</div>;
    }

    const onRoomClick = (clickedRoom: string) => {
        if (selectedRoom === clickedRoom) {
            // Deselect the room if it's already selected
            onRoomSelect(null);
        } else {
            onRoomSelect(clickedRoom);
        }
    };

    return (
        <li className="flex flex-col w-xs">
            {activeFloor.rooms.length === 0 ? (
                <div className="p-4 text-gray-500">部屋がありません。</div>
            ) : (
                activeFloor.rooms.map((room) => (
                    <ul key={room.id} className={`flex flex-col ${room.id === selectedRoom ? "bg-amber-200" : ""}`} onClick={() => onRoomClick(room.id)}>
                        <div className="p-2">
                            {room.name}
                        </div>
                        <Separator orientation="horizontal" />
                    </ul>
                ))
            )}
        </li>
    );
}
