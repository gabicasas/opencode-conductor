import type { Plugin } from "@opencode/plugin";
import type { Info as ToolInfo } from "@opencode/plugin/promise/tool";
export interface BackgroundTask {
    id: string;
    sessionID: string;
    parentSessionID: string;
    parentMessageID?: string;
    description: string;
    prompt: string;
    agent: string;
    status: "running" | "completed" | "failed" | "cancelled";
    startedAt: Date;
    completedAt?: Date;
    error?: string;
    progress: {
        toolCalls: number;
        lastUpdate: Date;
    };
}
export interface LaunchInput {
    description: string;
    prompt: string;
    agent: string;
    parentSessionID: string;
    parentMessageID?: string;
}
export interface BackgroundTaskArgs {
    description: string;
    prompt: string;
    agent: string;
}
export interface BackgroundOutputArgs {
    task_id: string;
    block?: boolean;
    timeout?: number;
}
export declare class BackgroundManager {
    private tasks;
    private ctx;
    private pollingInterval?;
    constructor(ctx: Plugin.Context);
    launch(input: LaunchInput): Promise<BackgroundTask>;
    cancel(id: string): Promise<string>;
    private pollRunningTasks;
    private completeTask;
    private notifyParentSession;
    getTask(id: string): BackgroundTask | undefined;
    private startPolling;
    private stopPolling;
    private hasRunningTasks;
}
export declare function createBackgroundTask(manager: BackgroundManager): ToolInfo;
export declare function createBackgroundOutput(manager: BackgroundManager): ToolInfo;
export declare function createBackgroundCancel(manager: BackgroundManager): ToolInfo;
