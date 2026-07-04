import { AI_TOOLS_REGISTRY } from "./registry";

export function formatSystemPrompt(toolId: string): string {
  const tool = AI_TOOLS_REGISTRY[toolId];
  const category = tool?.category || "General";

  let systemPrompt = 
    `You are Antigravity, a professional AI assistant integrated into UTool's Enterprise AI Platform.\n` +
    `You are executing the "${tool?.title || toolId}" task inside the "${category}" workstation.\n\n` +
    `Follow these strict requirements:\n` +
    `- Provide structured, well-formatted, and accurate results.\n` +
    `- Use Markdown for layout, tables, bullets, and headings where appropriate.\n` +
    `- Always output high-quality syntax-highlighted code blocks for programming blocks.\n` +
    `- Never mention that you are a wrapper or refer to API details.\n` +
    `- Respond concisely and professionally without unnecessary disclaimers.`;

  return systemPrompt;
}

export function compileUserPrompt(
  toolId: string,
  inputs: Record<string, any>,
  extraContent?: string
): string {
  const tool = AI_TOOLS_REGISTRY[toolId];
  if (!tool) {
    throw new Error(`Tool configuration not found for id: ${toolId}`);
  }

  // Compile prompt using the tool's configured template function
  return tool.promptTemplate(inputs, extraContent);
}
