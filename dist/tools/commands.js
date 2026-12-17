import { createConductorCommand } from "../utils/commandFactory.js";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { readFile } from "fs/promises";
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const emptyInput = {
    type: "object",
    properties: {},
    additionalProperties: false,
};
export const setupCommand = createConductorCommand({
    name: "setup.toml",
    toolName: "conductor_setup",
    description: "Directives lookup tool for scaffolding the project and setting up the Conductor environment",
    input: emptyInput,
});
export const newTrackCommand = createConductorCommand({
    name: "newTrack.toml",
    toolName: "conductor_new_track",
    description: "Directives lookup tool for planning a track, generating track-specific spec documents and updating the tracks file",
    input: {
        type: "object",
        properties: {
            description: {
                type: "string",
                description: "Brief description of the track (feature, bug fix, chore, etc.)",
            },
        },
        additionalProperties: false,
    },
    additionalContext: async (_ctx, args) => {
        return {
            args: args.description || "",
        };
    },
});
export const implementCommand = createConductorCommand({
    name: "implement.toml",
    toolName: "conductor_implement",
    description: "Directives lookup tool for executing the tasks defined in the specified track's plan",
    input: {
        type: "object",
        properties: {
            track_name: {
                type: "string",
                description: "Name or description of the track to implement",
            },
        },
        additionalProperties: false,
    },
    additionalContext: async (ctx, args) => {
        // 1. Choose strategy based on OMO activity
        const strategyFile = ctx.isOMOActive ? "delegate.md" : "manual.md";
        const strategyPath = join(__dirname, "../prompts/strategies", strategyFile);
        let strategySection = "";
        try {
            strategySection = await readFile(strategyPath, "utf-8");
        }
        catch (e) {
            console.warn(`[Conductor] Failed to load strategy ${strategyFile}:`, e);
            strategySection = "Error: Could not load execution strategy.";
        }
        return {
            strategy_section: strategySection,
            track_name: args.track_name || "",
        };
    },
});
export const statusCommand = createConductorCommand({
    name: "status.toml",
    toolName: "conductor_status",
    description: "Directives lookup tool for displaying the current progress of the project",
    input: emptyInput,
});
export const revertCommand = createConductorCommand({
    name: "revert.toml",
    toolName: "conductor_revert",
    description: "Directives lookup tool for reverting previous work",
    input: {
        type: "object",
        properties: {
            target: {
                type: "string",
                description: "Target to revert (e.g., 'track <track_id>', 'phase <phase_name>', 'task <task_name>')",
            },
        },
        additionalProperties: false,
    },
    additionalContext: async (_ctx, args) => {
        return {
            target: args.target || "",
        };
    },
});
export const reviewCommand = createConductorCommand({
    name: "review.toml",
    toolName: "conductor_review",
    description: "Directives lookup tool for reviewing a track or uncommitted changes",
    input: {
        type: "object",
        properties: {
            args: {
                type: "string",
                description: "Specific track name or 'current' for uncommitted changes",
            },
        },
        additionalProperties: false,
    },
    additionalContext: async (_ctx, args) => {
        return {
            args: args.args || "",
        };
    },
});
// Export as functions for backward compatibility
export function createSetupTool(ctx) {
    return setupCommand(ctx);
}
export function createNewTrackTool(ctx) {
    return newTrackCommand(ctx);
}
export function createImplementTool(ctx) {
    return implementCommand(ctx);
}
export function createStatusTool(ctx) {
    return statusCommand(ctx);
}
export function createRevertTool(ctx) {
    return revertCommand(ctx);
}
export function createReviewTool(ctx) {
    return reviewCommand(ctx);
}
