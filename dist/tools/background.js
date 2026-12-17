const BACKGROUND_TASK_DESCRIPTION = "Launch a specialized agent in the background to perform research or implementation tasks.";
const BACKGROUND_OUTPUT_DESCRIPTION = "Retrieve the results or status of a background task.";
export class BackgroundManager {
    tasks;
    ctx;
    pollingInterval;
    constructor(ctx) {
        this.tasks = new Map();
        this.ctx = ctx;
    }
    async launch(input) {
        if (!input.agent || input.agent.trim() === "") {
            throw new Error("Agent parameter is required");
        }
        const created = await this.ctx.session.create({
            parentID: input.parentSessionID,
            title: `Background: ${input.description}`,
        });
        const sessionID = created?.id;
        if (!sessionID) {
            throw new Error("Failed to create background session");
        }
        const task = {
            id: `bg_${Math.random().toString(36).substring(2, 10)}`,
            sessionID,
            parentSessionID: input.parentSessionID,
            parentMessageID: input.parentMessageID,
            description: input.description,
            prompt: input.prompt,
            agent: input.agent,
            status: "running",
            startedAt: new Date(),
            progress: {
                toolCalls: 0,
                lastUpdate: new Date(),
            },
        };
        this.tasks.set(task.id, task);
        this.startPolling();
        this.ctx.session.prompt({
            sessionID,
            agents: [{ name: input.agent }],
            text: input.prompt,
        }).catch((error) => {
            console.error("[Conductor] Background task error:", error);
            task.status = "failed";
            task.error = String(error);
        });
        return task;
    }
    async cancel(id) {
        const task = this.tasks.get(id);
        if (!task)
            return `Task not found: ${id}`;
        if (task.status !== "running")
            return `Task is not running (status: ${task.status})`;
        task.status = "cancelled";
        task.completedAt = new Date();
        // Attempt to notify parent session
        await this.ctx.session.prompt({
            sessionID: task.parentSessionID,
            text: `[BACKGROUND TASK CANCELLED] Task "${task.description}" has been manually cancelled.`,
        }).catch(() => { });
        return `Task ${id} cancelled successfully.`;
    }
    async pollRunningTasks() {
        try {
            const sessions = await this.ctx.session.list({});
            const list = Array.isArray(sessions) ? sessions : [];
            for (const task of this.tasks.values()) {
                if (task.status !== "running")
                    continue;
                const sessionInfo = list.find((s) => s.id === task.sessionID);
                if (sessionInfo?.status === "idle") {
                    this.completeTask(task);
                }
            }
            if (!this.hasRunningTasks()) {
                this.stopPolling();
            }
        }
        catch (e) {
            console.error("[Conductor] Polling error:", e);
        }
    }
    completeTask(task) {
        task.status = "completed";
        task.completedAt = new Date();
        this.notifyParentSession(task);
    }
    async notifyParentSession(task) {
        const message = `[BACKGROUND TASK COMPLETED] Task "${task.description}" finished. Use conductor_bg_output with task_id="${task.id}" to get results.`;
        await this.ctx.session.prompt({
            sessionID: task.parentSessionID,
            text: message,
        }).catch(() => { });
    }
    getTask(id) {
        return this.tasks.get(id);
    }
    startPolling() {
        if (this.pollingInterval)
            return;
        this.pollingInterval = setInterval(() => this.pollRunningTasks(), 3000);
    }
    stopPolling() {
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
            this.pollingInterval = undefined;
        }
    }
    hasRunningTasks() {
        return Array.from(this.tasks.values()).some(t => t.status === "running");
    }
}
export function createBackgroundTask(manager) {
    return {
        name: "conductor_bg_task",
        description: BACKGROUND_TASK_DESCRIPTION,
        input: {
            type: "object",
            properties: {
                description: { type: "string", description: "Short task description" },
                prompt: { type: "string", description: "Full detailed prompt for the agent" },
                agent: { type: "string", description: "Agent type to use" },
            },
            required: ["description", "prompt", "agent"],
            additionalProperties: false,
        },
        async execute(args, toolContext) {
            const task = await manager.launch({
                description: args.description,
                prompt: args.prompt,
                agent: args.agent.trim(),
                parentSessionID: toolContext.sessionID,
                parentMessageID: toolContext.messageID,
            });
            return { content: `Background task launched successfully. Task ID: ${task.id}` };
        },
    };
}
export function createBackgroundOutput(manager) {
    return {
        name: "conductor_bg_output",
        description: BACKGROUND_OUTPUT_DESCRIPTION,
        input: {
            type: "object",
            properties: {
                task_id: { type: "string", description: "Task ID to get output from" },
                block: { type: "boolean", description: "Wait for completion" },
                timeout: { type: "number", description: "Max wait time in ms" },
            },
            required: ["task_id"],
            additionalProperties: false,
        },
        async execute(args) {
            const task = manager.getTask(args.task_id);
            if (!task)
                return { content: `Task not found: ${args.task_id}` };
            if (args.block && task.status === "running") {
                const startTime = Date.now();
                const timeoutMs = Math.min(args.timeout ?? 60000, 600000);
                while (Date.now() - startTime < timeoutMs) {
                    await new Promise(r => setTimeout(r, 2000));
                    if (manager.getTask(args.task_id)?.status === "completed")
                        break;
                }
            }
            if (task.status === "completed") {
                return {
                    content: `### Results for: ${task.description}\n\nTask completed (session: ${task.sessionID}).`,
                };
            }
            return { content: `Task status: ${task.status}. (Started at: ${task.startedAt.toISOString()})` };
        },
    };
}
export function createBackgroundCancel(manager) {
    return {
        name: "conductor_bg_cancel",
        description: "Cancel a running background task",
        input: {
            type: "object",
            properties: {
                taskId: { type: "string", description: "Task ID to cancel" },
            },
            required: ["taskId"],
            additionalProperties: false,
        },
        async execute(args) {
            return { content: await manager.cancel(args.taskId) };
        },
    };
}
