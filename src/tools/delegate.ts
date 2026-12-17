import type { Plugin } from "@opencode/plugin"
import type { Info as ToolInfo, ToolContext } from "@opencode/plugin/promise/tool"

export function createDelegationTool(ctx: Plugin.Context): ToolInfo {
  return {
    name: "conductor_delegate",
    description: "Delegate a specific task to a specialized subagent",
    input: {
      type: "object",
      properties: {
        task_description: { type: "string", description: "Summary of the work" },
        subagent_type: { type: "string", description: "The name of the agent to call" },
        prompt: { type: "string", description: "Detailed instructions for the subagent" },
      },
      required: ["task_description", "subagent_type", "prompt"],
      additionalProperties: false,
    },
    async execute(args: any, toolContext: ToolContext) {
      // 1. Create a sub-session linked to the current one
      const created = await ctx.session.create({
        parentID: toolContext.sessionID,
        title: `${args.task_description} (Delegated to ${args.subagent_type})`,
      } as any)

      const sessionID = (created as any)?.id
      if (!sessionID) {
        return { content: "Error: Failed to create delegated session" }
      }

      // 2. Send the prompt to the subagent
      await ctx.session.prompt({
        sessionID,
        agents: [{ name: args.subagent_type }],
        text: args.prompt,
      })

      // 3. Wait/fetch response if supported by session API
      const messagesResult = await (ctx.session as any).messages?.({ sessionID })
      const lastMessage = messagesResult
        ?.filter?.((m: any) => m.info?.role === "assistant")
        .pop()

      const responseText = lastMessage?.parts
        ?.filter((p: any) => p.type === "text")
        .map((p: any) => p.text)
        .join("\n") || "Delegated task submitted."

      return {
        content: `${responseText}\n\n<task_metadata>\nsession_id: ${sessionID}\n</task_metadata>`,
      }
    },
  }
}
