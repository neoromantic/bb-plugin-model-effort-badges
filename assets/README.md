# Demo provenance

`badges.png` was captured on 13 December 2026 from the official BB 0.52.0 web UI in a clean, isolated runtime. The screenshot uses Model & Effort Badges 0.8.0 in its default tile placement, with rendering code from commit `0016504ed96320d9869d6e8b738a911d39200f22`. Antigravity Provider + 0.2.26 registers the Antigravity rows. The project, thread titles, and conversation are synthetic. No provider credentials were used and no models were run.

From top to bottom the rows show GPT-6.3-Astra (persistent), Gemini 4 Neon (extra high), Gemini 4 Carbon (high), Grok 4.7 (extra high), a local OpenCode Qwen4‑35B example (low), and Claude Opus 5.5 (Ultracode). The Astra tooltip is open. It uses the display name supplied through the isolated BB instance’s `customModels` setting.

Captured in the default dark theme with headless Chrome at 880×600 CSS pixels and 2× scale. The final 1760×544 PNG is the top portion of that capture. The crop preserves the original pixels. The DOM was checked for all six tiles, their computed colors, and the Astra model line inside BB’s visible tooltip.
