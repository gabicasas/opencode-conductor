import type { Plugin } from "@opencode/plugin";
import type { Info as ToolInfo } from "@opencode/plugin/promise/tool";
interface JsonSchemaObject {
    [key: string]: unknown;
    type: "object";
    properties: Record<string, {
        type: string;
        description?: string;
    }>;
    required?: string[];
    additionalProperties?: boolean;
}
interface ConductorCommandConfig {
    name: string;
    toolName?: string;
    description: string;
    input: JsonSchemaObject;
    requiresSetup?: boolean;
    additionalContext?: (ctx: Plugin.Context, args: any) => Promise<Record<string, string>>;
}
export declare function createConductorCommand(config: ConductorCommandConfig): (ctx: Plugin.Context) => ToolInfo;
export {};
