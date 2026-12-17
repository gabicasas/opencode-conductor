import { describe, it, expect, vi } from "vitest";
import MyPlugin from "./index.js";
describe("opencode-conductor v2 plugin", () => {
    it("defines plugin with expected id", () => {
        expect(MyPlugin.id).toBe("opencode-conductor");
    });
    it("registers all 6 conductor commands via ctx.command.transform and reloads", async () => {
        const addedCommands = [];
        const promptMock = vi.fn().mockResolvedValue(undefined);
        const reloadMock = vi.fn().mockResolvedValue(undefined);
        const mockCtx = {
            location: { directory: process.cwd() },
            command: {
                transform: vi.fn(async (fn) => {
                    fn({
                        add: (def) => addedCommands.push(def),
                    });
                }),
                reload: reloadMock,
            },
            session: {
                prompt: promptMock,
            },
        };
        await MyPlugin.setup(mockCtx);
        expect(mockCtx.command.transform).toHaveBeenCalledTimes(1);
        expect(reloadMock).toHaveBeenCalledTimes(1);
        const names = addedCommands.map((c) => c.name);
        expect(names).toEqual([
            "conductor:implement",
            "conductor:implements-with-agents",
            "conductor:implements-with-agents-adversarial",
            "conductor:newTrack",
            "conductor:revert",
            "conductor:review",
            "conductor:setup",
            "conductor:status",
        ]);
        const newTrack = addedCommands.find((c) => c.name === "conductor:newTrack");
        await newTrack.execute({
            sessionID: "sess_123",
            prompt: { text: "Add OAuth login", files: [], agents: [], skills: [] },
            delivery: "immediate",
        });
        expect(promptMock).toHaveBeenCalledTimes(1);
        const promptCall = promptMock.mock.calls[0][0];
        expect(promptCall.sessionID).toBe("sess_123");
        expect(promptCall.text).toContain("Add OAuth login");
        expect(promptCall.text).not.toContain("{{args}}");
    });
});
