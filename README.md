# Model & Effort Badges

See the model family and reasoning effort for each BB thread’s next turn. The sidebar shows a model letter and effort marks. Hover the badge for the full model name and effort.

![Model and effort badges in the BB sidebar](assets/badges.png)

## Install

Requires BB 0.46.1 and SDK 0.6.49 or later. Install the pinned Git release:

```sh
bb plugin install git:https://github.com/neoromantic/bb-plugin-model-effort-badges.git@v0.8.0 --yes
```

You can also install from **Community Plugins → Model & Effort Badges** once the catalog lists 0.8.0. For a source that already tracks 0.8.x, run `bb plugin update model-effort-badges --yes`.

If you have a pinned install or a catalog source that tracks `^0.7.0`, follow the [migration guide](MIGRATION.md) to keep your settings.

Use `bb plugin disable model-effort-badges` to turn off the badges. To uninstall, back up your settings as described in the migration guide, then run `bb plugin remove model-effort-badges`.

## Read the badges

| Model                                                            | Tile                                                                                                                          |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| GPT Astra, Sol, Luna                                             | `A`, `S`, `L` in the Codex color                                                                                              |
| Claude Opus, Sonnet, Haiku, Fable, including through Antigravity | `O`, `S`, `H`, `F` in warm orange                                                                                             |
| Gemini 4 Neon, Carbon, Hydrogen                                  | `N`, `C`, `H` in blue                                                                                                         |
| Orchestrator (Neon), Orchestrator (Carbon), Orchestrator (Argon) | `N`, `C`, `A` with a line above the letter                                                                                    |
| Grok 4.7 and Grok 4.7 Fast                                       | `G` and `F` in the sidebar text color                                                                                         |
| Qwen through OpenCode                                            | `Q` in gold                                                                                                                   |
| Other models                                                     | First letter of the model name in a known provider’s color, or neutral if the provider is unknown. `?` means BB has no model. |

Marks under the tile letter rank the effort like insignia. High, Extra High and Max have one, two and three small squares in the model color. Ultra or Ultracode has one larger pink square, and Persistent has two. None, Minimal, Low and Medium have no marks. The letter keeps the model color at every effort.

The `under` and `beside` placements use effort codes: `0` (None), `min` (Minimal), `l` (Low), `m` (Medium), `h` (High), `xh` (Extra High), `max` (Max), `u` (Ultra), `uc` (Ultracode) and `p` (Persistent). Other efforts use their first two letters. `u`, `uc` and `p` are bold pink, for example `Ap` with a pink `p` for GPT-6.3-Astra with Persistent. Orchestrator has no selectable effort and uses `+`, for example `N+` for Orchestrator (Neon).

The tile includes model colors. [True Colors](https://github.com/ChrBoebel/bb-plugin-provider-brand-marks) can customize those colors. Hover or use a screen reader to get the full model name and effort. For models without effort, the tooltip shows just the model name.

## Data

Each visible row reads `threads.defaultExecutionOptions`, which calls `GET /api/v1/threads/:id/default-execution-options`. This is the value the composer uses for the thread's next turn: the sticky override if set, else the last turn request, else the project default. On the server it is one indexed lookup, not a history scan.

Names come from `providers.models` once per provider. The plugin fetches a row again only when `updatedAt` or `status` changes in BB's live sidebar data. There are no timers or polling. The last answer for each thread and the provider names are kept in this browser's local storage, so badges show at once after a restart.

A message sent to a thread that is already running does not change `updatedAt`, so a model switch made that way shows once the thread goes idle.

## Setting

`Badge placement` (Settings → Installed plugins → Model & Effort Badges):

- `tile` (default): an 18px-wide model letter and effort marks in place of the logo for every provider. Every effort takes the same width.
- `under`: a 9px caption under every provider logo. Title width does not change.
- `beside`: a 10.5px chip next to every provider logo. It is easier to read but takes about three title characters.

```sh
bb plugin config model-effort-badges set placement under
bb plugin config model-effort-badges unset placement   # back to tile
```

## Compatibility

This full-trust plugin uses experimental BB APIs and internal attributes of the standard sidebar. A BB upgrade or replacement sidebar can make the badges disappear. It does not patch BB or its database.

- Internal markup it reads or decorates: `[data-sidebar-rename-row]`, `a[data-sidebar-thread-id]`, and the provider logo.
- The plugin runs as an app overlay (`experimental_appOverlay`), because it needs `useSidebarThreads`, `useSdk` and `useSettings`.
- It only adds its own element to `[data-sidebar-thread-provider]`, a line to that logo's tooltip, and an id to the row link's `aria-describedby`.
- With `tile`, the badge occupies the provider slot and keeps BB's provider label and tooltip.

## Data and access

The plugin reads thread execution settings and provider model names through your BB server. It stores no data on the server and adds no telemetry; the browser's local storage keeps the last model, effort and provider model names it read. BB and your configured providers have their own data handling and telemetry settings.

## Develop

Use Bun and an installed BB CLI:

```sh
bun install --frozen-lockfile
bun run check
bun test
bun run build
```

`bun run check` checks formatting with `bun fmt`, lints with oxlint and the [landmines](https://github.com/interfere-inc/landmines) rules, type-checks, then runs [Knip](https://knip.dev) for unused files and dependencies. `bun fmt` formats the repo in place. The landmines rules need Node 22.18 or later on `PATH`. `.oxlintrc.devkit.jsonc` is the shared [devkit](https://github.com/neoromantic/devkit) lint config, kept unchanged; this repo's lint exceptions go in `.oxlintrc.json`.
