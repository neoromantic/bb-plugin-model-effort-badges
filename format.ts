/** What BB would run on a thread's next turn (`threads.defaultExecutionOptions`). */
export type Execution = { model: string; reasoningLevel: string };

/** Display names from the provider's own model catalog. */
export type Catalog = {
  brandPrefix: string | null;
  models: readonly {
    id: string;
    model: string;
    displayName: string;
    supportedReasoningEfforts: readonly { reasoningEffort: string }[];
  }[];
  efforts: readonly { id: string; label: string }[];
};

export type Badge = {
  model: string;
  effort: string;
  vendor: string;
  orchestrator: boolean;
  tooltip: string;
  description: string;
};

const EFFORT_CODES = new Map([
  ["none", "0"],
  ["minimal", "min"],
  ["low", "l"],
  ["medium", "m"],
  ["high", "h"],
  ["xhigh", "xh"],
  ["max", "max"],
  ["ultra", "u"],
  ["ultracode", "uc"],
  ["persistent", "p"],
]);

const VENDOR = /\b(claude|gpt|gemini|grok|qwen)/i;
const NOT_FAMILY = new Set(["claude", "gpt", "gemini", "grok", "orchestrator"]);
const FILLER = new Set(["pro", "build"]);
const PROVIDER_VENDOR = new Map([
  ["codex", "gpt"],
  ["claude-code", "claude"],
  ["antigravity-plus", "gemini"],
  ["acp-grok", "grok"],
  ["acp-opencode", "opencode"],
]);

const UNKNOWN: Badge = {
  model: "?",
  effort: "",
  vendor: "",
  orchestrator: false,
  tooltip: "Model and effort unknown",
  description: "model and effort unknown",
};

function family(name: string, brandPrefix: string | null) {
  const brand = brandPrefix?.replace(/[^a-z0-9]+$/i, "").toLowerCase();
  const words = name
    .slice(name.lastIndexOf("/") + 1)
    .split(/[^a-z0-9.]+/i)
    .filter((word) => /[a-z]/i.test(word));
  const candidates = words.filter(
    (word) => !NOT_FAMILY.has(word.toLowerCase()) && word.toLowerCase() !== brand,
  );
  return (
    candidates.find((word) => !FILLER.has(word.toLowerCase())) ?? candidates[0] ?? words[0] ?? name
  );
}

export function toBadge(
  execution: Execution | null,
  catalog: Catalog | undefined,
  providerId: string,
) {
  if (!execution?.model.trim()) return UNKNOWN;
  const { model, reasoningLevel } = execution;
  const entry = catalog?.models.find((item) => item.id === model || item.model === model);
  const modelName = entry?.displayName || model;
  const effort = entry?.supportedReasoningEfforts.length === 0 ? "" : reasoningLevel;
  const effortName = catalog?.efforts.find((item) => item.id === effort)?.label ?? effort;
  const names = `${model} ${modelName}`;
  return {
    model: family(
      entry?.displayName || (model === "gemini-pro-orchestrator" ? "Carbon" : model),
      catalog?.brandPrefix ?? null,
    )
      .charAt(0)
      .toUpperCase(),
    effort: EFFORT_CODES.get(effort) ?? effort.slice(0, 2).toLowerCase(),
    vendor: VENDOR.exec(names)?.[1]?.toLowerCase() ?? PROVIDER_VENDOR.get(providerId) ?? "",
    orchestrator: /orchestrator/i.test(names),
    tooltip: effort ? `${modelName} · ${effortName}` : modelName,
    description: effort ? `${modelName}, ${effortName} reasoning effort` : modelName,
  } satisfies Badge;
}
