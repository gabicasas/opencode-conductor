import { Plugin } from "@opencode/plugin";
import * as fs from "fs";
import * as path from "path";
import ImplementPrompt from "./prompts/conductor/implement.json" with { type: "json" };
import ImplementsWithAgentsPrompt from "./prompts/conductor/implements-with-agents.json" with { type: "json" };
import ImplementsWithAgentsAdversarialPrompt from "./prompts/conductor/implements-with-agents-adversarial.json" with { type: "json" };
import NewTrackPrompt from "./prompts/conductor/newTrack.json" with { type: "json" };
import RevertPrompt from "./prompts/conductor/revert.json" with { type: "json" };
import ReviewPrompt from "./prompts/conductor/review.json" with { type: "json" };
import SetupPrompt from "./prompts/conductor/setup.json" with { type: "json" };
import StatusPrompt from "./prompts/conductor/status.json" with { type: "json" };
function getFilesRecursively(dir) {
    const results = [];
    if (!fs.existsSync(dir))
        return results;
    for (const file of fs.readdirSync(dir)) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        if (stat.isDirectory()) {
            results.push(...getFilesRecursively(filePath));
        }
        else if (filePath.endsWith(".json") || filePath.endsWith(".md")) {
            results.push(filePath);
        }
    }
    return results;
}
function getConductorEnvironment(directory) {
    const conductorPath = path.join(directory, "conductor");
    const files = fs.existsSync(conductorPath) ? getFilesRecursively(conductorPath) : [];
    const fileHierarchy = files
        .map((f) => path.relative(directory, f))
        .join("\n                    ");
    const setupOccurred = fs.existsSync(path.join(conductorPath, "setup_state.json"));
    return { fileHierarchy, setupOccurred };
}
function injectUserArgs(template, rawArgs) {
    const userArgs = rawArgs.trim();
    if (template.includes("{{args}}")) {
        return template.replaceAll("{{args}}", userArgs);
    }
    return userArgs ? `${template}\n\n${userArgs}` : template;
}
export const MyPlugin = Plugin.define({
    id: "opencode-conductor",
    async setup(ctx) {
        const directory = ctx.location.directory;
        const commands = [
            {
                name: "conductor:implement",
                description: ImplementPrompt.description,
                buildTemplate: () => {
                    const { fileHierarchy, setupOccurred } = getConductorEnvironment(directory);
                    return (ImplementPrompt.prompt +
                        `
            Environment Details: 
              - Directory: ${directory}
              - Conductor Setup: ${setupOccurred}
              - Current Conductor Files (Location: ${directory}/conductor)
                  File Tree:
                    ${fileHierarchy}
          `);
                },
            },
            {
                name: "conductor:implements-with-agents",
                description: ImplementsWithAgentsPrompt.description,
                buildTemplate: () => {
                    const { fileHierarchy, setupOccurred } = getConductorEnvironment(directory);
                    return (ImplementsWithAgentsPrompt.prompt +
                        `
            Environment Details: 
              - Directory: ${directory}
              - Conductor Setup: ${setupOccurred}
              - Current Conductor Files (Location: ${directory}/conductor)
                  File Tree:
                    ${fileHierarchy}
          `);
                },
            },
            {
                name: "conductor:implements-with-agents-adversarial",
                description: ImplementsWithAgentsAdversarialPrompt.description,
                buildTemplate: () => {
                    const { fileHierarchy, setupOccurred } = getConductorEnvironment(directory);
                    return (ImplementsWithAgentsAdversarialPrompt.prompt +
                        `
            Environment Details: 
              - Directory: ${directory}
              - Conductor Setup: ${setupOccurred}
              - Current Conductor Files (Location: ${directory}/conductor)
                  File Tree:
                    ${fileHierarchy}
          `);
                },
            },
            {
                name: "conductor:newTrack",
                description: NewTrackPrompt.description,
                buildTemplate: () => NewTrackPrompt.prompt,
            },
            {
                name: "conductor:revert",
                description: RevertPrompt.description,
                buildTemplate: () => RevertPrompt.prompt,
            },
            {
                name: "conductor:review",
                description: ReviewPrompt.description,
                buildTemplate: () => {
                    const { fileHierarchy, setupOccurred } = getConductorEnvironment(directory);
                    return (ReviewPrompt.prompt +
                        `
            Environment Details: 
              - Directory: ${directory}
              - Conductor Setup: ${setupOccurred}
              - Current Conductor Files (Location: ${directory}/conductor)
                  File Tree:
                    ${fileHierarchy}
          `);
                },
            },
            {
                name: "conductor:setup",
                description: SetupPrompt.description,
                buildTemplate: () => {
                    const { fileHierarchy, setupOccurred } = getConductorEnvironment(directory);
                    return (SetupPrompt.prompt +
                        `
            Environment Details: 
              - Directory: ${directory}
              - Conductor Setup: ${setupOccurred}
              - Current Conductor Files (with tracks) (${directory}/conductor)
                File Tree:
                  ${fileHierarchy}

              **CRITICAL ENVIRONMENTAL OVERRIDE:** You are an OpenCode plugin. Use .opencodeignore or .gitignore for analysis. .gemini files are not used in this environment.
          `);
                },
            },
            {
                name: "conductor:status",
                description: StatusPrompt.description,
                buildTemplate: () => {
                    const { fileHierarchy, setupOccurred } = getConductorEnvironment(directory);
                    return (StatusPrompt.prompt +
                        `

          
          ***Current Environment Details***: 
            - Current Working Directory: ${directory}
            - Conductor Setup Process Completed: ${setupOccurred}
            - Current Conductor Files (with tracks) (${directory}/conductor)
                File Tree:
                  ${fileHierarchy}
        `);
                },
            },
        ];
        await ctx.command.transform((editor) => {
            for (const cmd of commands) {
                editor.add({
                    name: cmd.name,
                    description: cmd.description,
                    execute: async (input) => {
                        const text = injectUserArgs(cmd.buildTemplate(), input.prompt.text);
                        await ctx.session.prompt({
                            sessionID: input.sessionID,
                            text,
                            files: input.prompt.files,
                            agents: input.prompt.agents,
                            skills: input.prompt.skills,
                            delivery: input.delivery,
                        });
                    },
                });
            }
        });
        await ctx.command.reload();
    },
});
export default MyPlugin;
