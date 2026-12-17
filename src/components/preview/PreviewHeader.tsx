"use client";

import { ChangeEvent, useRef } from "react";
import { Button } from "@/components/ui/button";
import { UploadIcon } from "lucide-react";

export default function PreviewHeader({ onLoadFile }: { onLoadFile: (file: File) => void }) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        onLoadFile(file);
    };

    return (
        <header className="flex flex-col border-b bg-zinc-100">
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
        </header>
    );
}