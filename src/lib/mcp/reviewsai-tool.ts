import { ToolError, type JsonValueInput, type ToolHandlerResult } from "@lovable.dev/mcp-js";
import { TOOLS, ReviewsAiToolError, makeReviewsAiContext, readMcpEnv } from "./core";

// Recursively narrow unknown tool results without casts or a JSON round-trip.
export function toJsonValueInput(value: unknown): JsonValueInput {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (Array.isArray(value)) return value.map((item: unknown) => item === undefined ? null : toJsonValueInput(item));
  if (typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const result: { [key: string]: JsonValueInput } = {};
    for (const [key, item] of Object.entries(value)) {
      if (item !== undefined) {
        Object.defineProperty(result, key, { value: toJsonValueInput(item), enumerable: true, configurable: true, writable: true });
      }
    }
    return result;
  }
  throw new ReviewsAiToolError("ReviewsAI returned an unsupported JSON value. Please try again later.");
}

// Shared handler for the ReviewsAI tools. Each tool is declared with literal
// metadata in its own file under ./tools/ (the @lovable.dev/mcp-js build only
// picks up tools declared that way) and delegates its work here.
export async function runReviewsAiTool(
  name: string,
  args: Record<string, unknown>,
  ctx: { getToken(): string | undefined | null; getUserId(): string | undefined | null },
): Promise<ToolHandlerResult> {
  const def = TOOLS.find((t) => t.name === name);
  if (!def) throw new ToolError(`Unknown ReviewsAI tool: ${name}`);
  const token = ctx.getToken();
  const userId = ctx.getUserId();
  if (!token || !userId) throw new ToolError("Sign in to ReviewsAI to use this tool.");
  try {
    const result = await def.run(args as Record<string, any>, makeReviewsAiContext(token, userId, readMcpEnv()));
    const structuredContent = toJsonValueInput(result);
    return {
      content: [{ type: "text", text: JSON.stringify(structuredContent) }],
      structuredContent,
    };
  } catch (e) {
    if (e instanceof ReviewsAiToolError) throw new ToolError(e.message);
    console.error("[mcp] tool failure", name, e);
    throw new ToolError("ReviewsAI internal error. Please try again later.");
  }
}
