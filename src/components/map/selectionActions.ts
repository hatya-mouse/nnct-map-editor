import {
    ClipboardPasteIcon,
    CopyIcon,
    ScissorsIcon,
    type LucideIcon,
} from "lucide-react";

export type SelectionActionId = "copy" | "cut" | "paste";
export type SelectionShortcutCommand = SelectionActionId | "cancel";

export interface SelectionShortcutSpec {
    key: string;
    ctrlOrMeta: boolean;
    display: string;
}

export interface SelectionActionDef {
    id: SelectionActionId;
    label: string;
    Icon: LucideIcon;
    shortcut: SelectionShortcutSpec;
}

/// Co-located button definitions and keyboard shortcut specs for selection clipboard actions.
export const SELECTION_ACTIONS: readonly SelectionActionDef[] = [
    {
        id: "copy",
        label: "コピー",
        Icon: CopyIcon,
        shortcut: { key: "c", ctrlOrMeta: true, display: "Ctrl/Cmd+C" },
    },
    {
        id: "cut",
        label: "切り取り",
        Icon: ScissorsIcon,
        shortcut: { key: "x", ctrlOrMeta: true, display: "Ctrl/Cmd+X" },
    },
    {
        id: "paste",
        label: "ペースト",
        Icon: ClipboardPasteIcon,
        shortcut: { key: "v", ctrlOrMeta: true, display: "Ctrl/Cmd+V" },
    },
] as const;

export const CANCEL_SHORTCUT: SelectionShortcutSpec = {
    key: "Escape",
    ctrlOrMeta: false,
    display: "Esc",
};

interface ShortcutKeyEventLike {
    key: string;
    ctrlKey: boolean;
    metaKey: boolean;
    altKey: boolean;
    shiftKey: boolean;
    defaultPrevented: boolean;
    target: EventTarget | null;
}

function isEditableTarget(target: EventTarget | null): boolean {
    if (!target || typeof target !== "object") return false;
    const tagName = "tagName" in target && typeof target.tagName === "string"
        ? target.tagName.toUpperCase()
        : "";
    if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
        return true;
    }
    return "isContentEditable" in target && target.isContentEditable === true;
}

/// Matches a keydown event against SELECTION_ACTIONS and CANCEL_SHORTCUT.
export function matchSelectionShortcut(
    event: ShortcutKeyEventLike,
): SelectionShortcutCommand | null {
    if (event.defaultPrevented || isEditableTarget(event.target)) return null;

    if (
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        event.key === CANCEL_SHORTCUT.key
    ) {
        return "cancel";
    }

    if (event.altKey || event.shiftKey) return null;
    const hasPrimaryModifier = event.ctrlKey || event.metaKey;
    const lowerKey = event.key.toLowerCase();

    for (const action of SELECTION_ACTIONS) {
        if (
            action.shortcut.ctrlOrMeta === hasPrimaryModifier &&
            action.shortcut.key === lowerKey
        ) {
            return action.id;
        }
    }

    return null;
}
