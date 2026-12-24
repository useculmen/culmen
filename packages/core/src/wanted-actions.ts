import type { AgentTool, ToolResult } from "./engines/bridge/offers.ts";
import { writeHidden } from "./hidden-text.ts";

export interface ToolCall {
  readonly name: string;
  readonly input: Record<string, unknown>;
}

export interface WantedActions {
  readonly text: string;
  readonly problems: readonly string[];
  readonly run: (options?: { signal?: AbortSignal }) => Promise<readonly ToolResult[]>;
}

export const changingTools = (tools: readonly AgentTool[]): readonly AgentTool[] =>
  tools.filter(({ effect, offered }) => offered !== undefined && effect !== "read");

const wordsOf = (name: string) => name.replaceAll(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);

const showFields = (fields: object): string =>
  Object.entries(fields)
    .map(([name, value]) => `${wordsOf(name)} ${showValue(value)}`)
    .join(", ");

const showText = (text: string) => `“${writeHidden(text.replaceAll(/[“”]/g, '"'), "prose")}”`;

const showValue = (value: unknown): string => {
  if (typeof value === "string") return showText(value);
  if (Array.isArray(value)) return `[${value.map(showValue).join(", ")}]`;
  return typeof value === "object" && value !== null ? `(${showFields(value)})` : String(value);
};

const showCall = ({ offered, inputSchema }: AgentTool, input: Record<string, unknown>) => {
  const { summary } = offered!;
  if (Object.keys(input).length === 0) return summary;
  const takesOne = Object.keys(inputSchema.properties ?? {}).length === 1;
  const [first] = Object.values(input);
  return `${summary}: ${takesOne && typeof first !== "boolean" ? showValue(first) : showFields(input)}`;
};

const copyInput = (input: Record<string, unknown>) =>
  JSON.parse(JSON.stringify(input)) as Record<string, unknown>;

export const checkCalls = (
  tools: readonly AgentTool[],
  calls: readonly ToolCall[],
): WantedActions => {
  const steps = calls.map(({ name, input: given }) => {
    const input = copyInput(given);
    const tool = changingTools(tools).find((offered) => offered.name === name);
    const problems = tool ? tool.offered!.check(input) : [`There is no ${name} action.`];
    return { tool, input, problems, text: tool ? showCall(tool, input) : name };
  });
  const problems = steps.flatMap((step) => step.problems);
  return {
    text: steps.map(({ text }) => text).join("; "),
    problems,
    run: async (options) => {
      const results: ToolResult[] = [];
      if (problems.length > 0) return results;
      for (const { tool, input } of steps) {
        const result = await tool!.run(input, options);
        results.push(result);
        if (!result.ok) break;
      }
      return results;
    },
  };
};
