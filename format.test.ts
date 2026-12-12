import { expect, test } from "bun:test";
import { toBadge, type Catalog } from "./format";

const efforts = (...ids: string[]) => ids.map((reasoningEffort) => ({ reasoningEffort }));
const model = (id: string, displayName: string, reasoning = efforts("low", "high")) => ({
  id,
  model: id,
  displayName,
  supportedReasoningEfforts: reasoning,
});

const codex: Catalog = {
  brandPrefix: "GPT-",
  models: [
    model("gpt-6-astra", "GPT-6-Astra"),
    model("gpt-6.1-sol", "GPT-6.1-Sol"),
    model("gpt-6.3-astra", "GPT-6.3-Astra", efforts("high", "persistent")),
  ],
  efforts: [
    { id: "high", label: "High" },
    { id: "xhigh", label: "Extra High" },
  ],
};

const claude: Catalog = {
  brandPrefix: "Claude ",
  models: [model("claude-opus-5-5", "Opus 5.5"), model("opus", "Opus alias")],
  efforts: [{ id: "ultracode", label: "Ultracode" }],
};

const antigravity: Catalog = {
  brandPrefix: null,
  models: [
    model("gemini-4-neon", "Gemini 4 Neon", efforts("low", "xhigh")),
    model("gemini-4-hydrogen", "Gemini 4 Hydrogen", []),
    model("gemini-pro-orchestrator-argon", "Orchestrator (Argon)", []),
    model("claude-sonnet-5-5", "Claude Sonnet 5.5", []),
  ],
  efforts: [{ id: "xhigh", label: "Extra High" }],
};

const grok: Catalog = {
  brandPrefix: null,
  models: [model("grok-4.7", "Grok 4.7"), model("grok-4.7-build-fast", "Grok 4.7 Fast")],
  efforts: [{ id: "xhigh", label: "Extra High" }],
};

const opencode: Catalog = {
  brandPrefix: null,
  models: [model("lab/acme/Qwen4-8B-GGUF:Q4_K", "Lab / Qwen4-8B Q4_K (Local)", efforts("default"))],
  efforts: [{ id: "high", label: "High" }],
};

test("uses catalog names without the vendor brand", () => {
  expect(toBadge({ model: "gpt-6-astra", reasoningLevel: "high" }, codex, "codex")).toEqual({
    model: "A",
    effort: "h",
    vendor: "gpt",
    orchestrator: false,
    tooltip: "GPT-6-Astra · High",
    description: "GPT-6-Astra, High reasoning effort",
  });
  expect(toBadge({ model: "gpt-6.1-sol", reasoningLevel: "xhigh" }, codex, "codex")).toMatchObject({
    model: "S",
    effort: "xh",
  });
  expect(
    toBadge({ model: "claude-opus-5-5", reasoningLevel: "ultracode" }, claude, "claude-code"),
  ).toMatchObject({ model: "O", effort: "uc", vendor: "claude", tooltip: "Opus 5.5 · Ultracode" });
  expect(toBadge({ model: "opus", reasoningLevel: "high" }, claude, "claude-code")).toMatchObject({
    model: "O",
    vendor: "claude",
  });
});

test("marks persistent effort with its own code", () => {
  expect(
    toBadge({ model: "gpt-6.3-astra", reasoningLevel: "persistent" }, codex, "codex"),
  ).toMatchObject({
    model: "A",
    effort: "p",
    tooltip: "GPT-6.3-Astra · persistent",
  });
});

test("names Antigravity models by family and vendor", () => {
  expect(
    toBadge({ model: "gemini-4-neon", reasoningLevel: "xhigh" }, antigravity, "antigravity-plus"),
  ).toEqual({
    model: "N",
    effort: "xh",
    vendor: "gemini",
    orchestrator: false,
    tooltip: "Gemini 4 Neon · Extra High",
    description: "Gemini 4 Neon, Extra High reasoning effort",
  });
  expect(
    toBadge(
      { model: "gemini-pro-orchestrator-argon", reasoningLevel: "medium" },
      antigravity,
      "antigravity-plus",
    ),
  ).toMatchObject({ model: "A", vendor: "gemini", orchestrator: true });
  expect(
    toBadge(
      { model: "claude-sonnet-5-5", reasoningLevel: "medium" },
      antigravity,
      "antigravity-plus",
    ),
  ).toMatchObject({ model: "S", vendor: "claude" });
});

test("drops the effort of models without reasoning", () => {
  expect(
    toBadge(
      { model: "gemini-4-hydrogen", reasoningLevel: "medium" },
      antigravity,
      "antigravity-plus",
    ),
  ).toMatchObject({
    model: "H",
    effort: "",
    tooltip: "Gemini 4 Hydrogen",
    description: "Gemini 4 Hydrogen",
  });
});

test("keeps the Grok letter when the name has no other word", () => {
  expect(toBadge({ model: "grok-4.7", reasoningLevel: "xhigh" }, grok, "acp-grok")).toMatchObject({
    model: "G",
    effort: "xh",
    vendor: "grok",
  });
  expect(
    toBadge({ model: "grok-4.7-build-fast", reasoningLevel: "high" }, grok, "acp-grok"),
  ).toMatchObject({
    model: "F",
    vendor: "grok",
  });
});

test("reads local models after their server prefix", () => {
  const id = "lab/acme/Qwen4-8B-GGUF:Q4_K";
  expect(toBadge({ model: id, reasoningLevel: "default" }, opencode, "acp-opencode")).toMatchObject(
    {
      model: "Q",
      effort: "de",
      vendor: "qwen",
      tooltip: "Lab / Qwen4-8B Q4_K (Local) · default",
    },
  );
  expect(toBadge({ model: id, reasoningLevel: "high" }, undefined, "acp-opencode")).toMatchObject({
    model: "Q",
    vendor: "qwen",
  });
  expect(
    toBadge({ model: "lab/acme/Mistral-9B", reasoningLevel: "high" }, opencode, "acp-opencode"),
  ).toMatchObject({ model: "M", vendor: "opencode" });
});

test("shows raw ids for models and efforts the catalog does not list", () => {
  const blank: Catalog = { brandPrefix: null, models: [model("constructor", "")], efforts: [] };
  expect(
    toBadge({ model: "constructor", reasoningLevel: "toString" }, blank, "constructor"),
  ).toEqual({
    model: "C",
    effort: "to",
    vendor: "",
    orchestrator: false,
    tooltip: "constructor · toString",
    description: "constructor, toString reasoning effort",
  });
  expect(
    toBadge({ model: "claude-sonnet-9", reasoningLevel: "turbo" }, claude, "claude-code"),
  ).toMatchObject({
    model: "S",
    effort: "tu",
    tooltip: "claude-sonnet-9 · turbo",
    description: "claude-sonnet-9, turbo reasoning effort",
  });
  const letters = Object.fromEntries(
    [
      ["grok-4", "acp-grok"],
      ["grok-4.7-build-fast", "acp-grok"],
      ["gemini-pro-orchestrator", "antigravity-plus"],
      ["gemini-pro-orchestrator-neon", "antigravity-plus"],
      ["gemini-4-hydrogen", "antigravity-plus"],
      ["gpt-6.3-astra", "codex"],
      ["opus", "claude-code"],
    ].map(([model, provider]) => {
      const badge = toBadge({ model: model!, reasoningLevel: "max" }, undefined, provider!);
      return [model, `${badge.model}${badge.effort} ${badge.vendor}`];
    }),
  );
  expect(letters).toEqual({
    "grok-4": "Gmax grok",
    "grok-4.7-build-fast": "Fmax grok",
    "gemini-pro-orchestrator": "Cmax gemini",
    "gemini-pro-orchestrator-neon": "Nmax gemini",
    "gemini-4-hydrogen": "Hmax gemini",
    "gpt-6.3-astra": "Amax gpt",
    opus: "Omax claude",
  });
  expect(
    toBadge({ model: "openrouter/mistral/devstral-3", reasoningLevel: "high" }, undefined, "pi"),
  ).toMatchObject({ model: "D", vendor: "", tooltip: "openrouter/mistral/devstral-3 · high" });
});

test("keeps a thread without a model honest", () => {
  for (const execution of [
    null,
    { model: "", reasoningLevel: "high" },
    { model: "  ", reasoningLevel: "high" },
  ])
    expect(toBadge(execution, codex, "codex")).toMatchObject({
      model: "?",
      effort: "",
      tooltip: "Model and effort unknown",
    });
});
