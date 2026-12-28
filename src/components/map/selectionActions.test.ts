import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { matchSelectionShortcut } from "./selectionActions";

function keyEvent(overrides: Partial<Parameters<typeof matchSelectionShortcut>[0]> = {}) {
    return {
        key: "",
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        shiftKey: false,
        defaultPrevented: false,
        target: null,
        ...overrides,
    };
}

describe("matchSelectionShortcut", () => {
    it("matches copy, cut, paste with Ctrl or Meta, and Escape for cancel", () => {
        assert.equal(matchSelectionShortcut(keyEvent({ key: "c", ctrlKey: true })), "copy");
        assert.equal(matchSelectionShortcut(keyEvent({ key: "C", metaKey: true })), "copy");
        assert.equal(matchSelectionShortcut(keyEvent({ key: "x", ctrlKey: true })), "cut");
        assert.equal(matchSelectionShortcut(keyEvent({ key: "v", metaKey: true })), "paste");
        assert.equal(matchSelectionShortcut(keyEvent({ key: "Escape" })), "cancel");
    });

    it("ignores unmodified keys, extra modifiers, defaultPrevented events, and editable inputs", () => {
        assert.equal(matchSelectionShortcut(keyEvent({ key: "c" })), null);
        assert.equal(matchSelectionShortcut(keyEvent({ key: "c", ctrlKey: true, shiftKey: true })), null);
        assert.equal(matchSelectionShortcut(keyEvent({ key: "v", ctrlKey: true, altKey: true })), null);
        assert.equal(matchSelectionShortcut(keyEvent({ key: "c", ctrlKey: true, defaultPrevented: true })), null);
        assert.equal(
            matchSelectionShortcut(keyEvent({ key: "v", ctrlKey: true, target: { tagName: "INPUT" } as unknown as EventTarget })),
            null,
        );
        assert.equal(
            matchSelectionShortcut(keyEvent({ key: "Escape", target: { isContentEditable: true } as unknown as EventTarget })),
            null,
        );
    });
});
