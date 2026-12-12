import { useEffect, useRef, useState } from "react";
import {
  definePluginApp,
  experimental_useSidebarThreads as useSidebarThreads,
  useSdk,
  useSettings,
} from "@get-bb/plugin-sdk/app";
import { toBadge, type Badge, type Catalog, type Execution } from "./format";

const ICON = "[data-sidebar-thread-provider]";
const BADGE = "data-model-effort";
const TIP = "data-model-effort-tip";
// WARNING: a :has() rule in place of this attribute restyles the whole sidebar on every row change.
const TILE = "data-model-effort-tile";

type Placement = "tile" | "under" | "beside";
type Entry = { key: string; execution: Execution | null };

const CACHE_KEY = "model-effort-badges:executions";
const CATALOG_KEY = "model-effort-badges:catalogs";

const CSS = `
[${BADGE}] { pointer-events: none; white-space: nowrap; color: var(--muted-foreground); font-variant-numeric: tabular-nums; }
[${BADGE}] b { font-weight: 650; color: var(--sidebar-foreground); }
[${BADGE}] b + span { margin-left: .5px; font-weight: 550; }
[${BADGE}] [id] { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
[${BADGE}][data-placement="under"] { position: absolute; left: 50%; top: calc(100% - .75px); transform: translateX(-50%); font-size: 9px; line-height: 7px; letter-spacing: .02em; }
[${BADGE}][data-placement="beside"] { display: inline-flex; align-items: baseline; flex-shrink: 0; margin: 0 6px 0 -2px; padding: 0 4px; border-radius: 4px; font-size: 10.5px; line-height: 16px; background: color-mix(in oklab, var(--muted-foreground) 14%, transparent); }
[data-sidebar-thread-provider][${TILE}] { width: auto; min-width: 18px; margin-right: 4px; justify-content: flex-start; }
[data-sidebar-thread-provider][${TILE}] > :not([${BADGE}]) { display: none; }
[${BADGE}][data-placement="tile"] { --effort-width: 0px; --effort-mark: 2px; position: relative; display: inline-flex; align-items: baseline; justify-content: center; width: 18px; padding-bottom: 3px; font-size: var(--text-2xs); line-height: 14px; font-weight: 600; color: var(--muted-foreground); }
[${BADGE}][data-placement="tile"][data-vendor] { color: light-dark(oklch(from var(--tile) .45 min(calc(c * var(--pbm-chroma-scale, 1)), var(--pbm-chroma-cap, .17)) h), oklch(from var(--tile) .82 min(calc(c * var(--pbm-chroma-scale, 1)), var(--pbm-chroma-cap, .17)) h)); }
[${BADGE}][data-placement="tile"][data-vendor="grok"] { color: var(--sidebar-foreground); }
[${BADGE}][data-placement="tile"] b { font-size: 1.1em; font-weight: 700; letter-spacing: 0; color: inherit; }
[${BADGE}][data-placement="tile"] b + span { display: none; }
[${BADGE}][data-placement="tile"]::after { content: ""; position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); height: var(--effort-mark); width: var(--effort-width); background: repeating-linear-gradient(to right, var(--effort-accent, currentColor) 0 var(--effort-mark), transparent 0 calc(var(--effort-mark) + 1px)); }
[${BADGE}][data-placement="tile"][data-orchestrator]::before { content: ""; position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 8px; height: 1px; background: currentColor; }
[${BADGE}]:not([data-placement="tile"])[data-orchestrator] b::after { content: "+"; }
[${BADGE}][data-effort="h"] { --effort-width: 2px; }
[${BADGE}][data-effort="xh"] { --effort-width: 5px; }
[${BADGE}][data-effort="max"] { --effort-width: 8px; }
[${BADGE}]:is([data-effort="u"], [data-effort="uc"], [data-effort="p"]) { --effort-width: 3px; --effort-mark: 3px; --effort-accent: light-dark(oklch(from #E0569B .55 .2 h), oklch(from #E0569B .72 .19 h)); }
[${BADGE}][data-effort="p"] { --effort-width: 7px; }
[${BADGE}]:not([data-placement="tile"]):is([data-effort="u"], [data-effort="uc"], [data-effort="p"]) b + span { color: var(--effort-accent); font-weight: 700; }
[${BADGE}][data-vendor="claude"] { --tile: var(--pbm-brand-claude-code, #D97757); }
[${BADGE}][data-vendor="gpt"] { --tile: var(--pbm-brand-codex, #10A37F); }
[${BADGE}][data-vendor="gemini"] { --tile: var(--pbm-brand-antigravity-plus, #4285F4); }
[${BADGE}][data-vendor="qwen"] { --tile: #C9A227; }
[${BADGE}][data-vendor="opencode"] { --tile: var(--pbm-brand-acp-opencode, #B8C425); }
[${TIP}] { margin-top: 1px; opacity: .8; }
`;

function badgeOf(icon: Element) {
  const inside = icon.querySelector<HTMLElement>(`:scope > [${BADGE}]`);
  if (inside) return inside;
  const next = icon.nextElementSibling;
  return next instanceof HTMLElement && next.hasAttribute(BADGE) ? next : null;
}

function rowLink(icon: Element) {
  return (
    icon
      .closest("[data-sidebar-rename-row]")
      ?.querySelector<HTMLAnchorElement>("a[data-sidebar-thread-id]") ?? null
  );
}

function setText(node: Element, text: string) {
  if (node.textContent !== text) node.textContent = text;
}

function describedBy(link: Element, id: string, add: boolean) {
  const ids = (link.getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .filter((token) => token && token !== id);
  if (add) ids.push(id);
  const next = ids.join(" ");
  if (next !== (link.getAttribute("aria-describedby") ?? "")) {
    if (next) link.setAttribute("aria-describedby", next);
    else link.removeAttribute("aria-describedby");
  }
}

function removeBadge(badge: HTMLElement) {
  const id = badge.querySelector("[id]")?.id;
  const link = rowLink(badge.closest(ICON) ?? badge);
  badge.closest(ICON)?.removeAttribute(TILE);
  if (id && link) describedBy(link, id, false);
  badge.remove();
}

function ModelEffortBadges() {
  const sdk = useSdk();
  const { threads } = useSidebarThreads();
  const setting = useSettings().values?.placement;
  const placement: Placement = setting === "under" || setting === "beside" ? setting : "tile";
  const [executions, setExecutions] = useState(
    () => new Map<string, Entry>(JSON.parse(localStorage.getItem(CACHE_KEY) ?? "[]")),
  );
  const [catalogs, setCatalogs] = useState(
    () => new Map<string, Catalog>(JSON.parse(localStorage.getItem(CATALOG_KEY) ?? "[]")),
  );
  const latest = useRef({ threads, executions, catalogs, placement });
  latest.current = { threads, executions, catalogs, placement };
  const schedule = useRef(() => {});

  useEffect(() => {
    let alive = true;
    let frame = 0;
    let ids = 0;
    const requested = new Map(
      [...latest.current.executions].map(([threadId, entry]) => [threadId, entry.key]),
    );
    const requestedCatalogs = new Set<string>();

    const loadExecution = (threadId: string, key: string) => {
      requested.set(threadId, key);
      sdk.threads.defaultExecutionOptions({ threadId }).then(
        (options) => {
          if (!alive || requested.get(threadId) !== key) return;
          const execution = options && {
            model: options.model,
            reasoningLevel: options.reasoningLevel,
          };
          setExecutions((prev) => new Map(prev).set(threadId, { key, execution }));
        },
        () => {},
      );
    };

    const loadCatalog = (providerId: string) => {
      requestedCatalogs.add(providerId);
      sdk.providers.models({ providerId }).then(
        (options) => {
          if (!alive) return;
          const provider = options.providers.find((entry) => entry.id === providerId);
          setCatalogs((prev) =>
            new Map(prev).set(providerId, {
              brandPrefix: provider?.strings?.brandPrefix ?? null,
              models: [...options.models, ...options.selectedOnlyModels],
              efforts: provider?.reasoningLevels ?? [],
            }),
          );
        },
        () => {},
      );
    };

    const render = (
      icon: HTMLElement,
      link: HTMLAnchorElement,
      threadId: string,
      badge: Badge,
      placement: Placement,
    ) => {
      let el = badgeOf(icon);
      if (!el) {
        el = document.createElement("span");
        el.setAttribute(BADGE, "");
        el.setAttribute("aria-hidden", "true");
        const description = document.createElement("span");
        description.id = `model-effort-${++ids}`;
        el.append(document.createElement("b"), document.createElement("span"), description);
      }
      if (placement === "beside" ? el.previousElementSibling !== icon : el.parentElement !== icon) {
        if (placement === "beside") icon.after(el);
        else icon.append(el);
      }
      el.dataset.placement = placement;
      icon.toggleAttribute(TILE, placement === "tile");
      el.dataset.thread = threadId;
      el.dataset.effort = badge.effort;
      if (badge.vendor) el.dataset.vendor = badge.vendor;
      else delete el.dataset.vendor;
      el.toggleAttribute("data-orchestrator", badge.orchestrator);
      el.dataset.tooltip = badge.tooltip;
      const [model, effort, description] = el.children;
      setText(model!, badge.model);
      setText(effort!, badge.effort);
      setText(description!, badge.description);
      describedBy(link, description!.id, true);
    };

    const showTooltip = () => {
      const icon = document.querySelector<HTMLElement>(`${ICON}[data-state$="open"]`);
      const text = icon && badgeOf(icon)?.dataset.tooltip;
      const hidden = icon && document.getElementById(icon.getAttribute("aria-describedby") ?? "");
      const box = hidden && (hidden.closest("[data-state]") ?? hidden.parentElement);
      if (!text || !box || box.querySelector(`[${TIP}]`)) return;
      const line = document.createElement("div");
      line.setAttribute(TIP, "");
      line.setAttribute("aria-hidden", "true");
      line.textContent = text;
      box.append(line);
    };

    const sync = () => {
      frame = 0;
      const { threads, executions, catalogs, placement } = latest.current;
      const keys = new Map(
        threads.map((thread) => [thread.id, `${thread.updatedAt}:${thread.status}`]),
      );
      for (const badge of document.querySelectorAll<HTMLElement>(`[${BADGE}]`)) {
        const icon = badge.parentElement?.matches(ICON)
          ? badge.parentElement
          : badge.previousElementSibling;
        if (!icon?.matches(ICON) || rowLink(icon)?.dataset.sidebarThreadId !== badge.dataset.thread)
          removeBadge(badge);
      }
      for (const icon of document.querySelectorAll<HTMLElement>(ICON)) {
        const link = rowLink(icon);
        const threadId = link?.dataset.sidebarThreadId;
        const providerId = icon.dataset.sidebarThreadProvider;
        if (!link || !threadId || !providerId) continue;
        const key = keys.get(threadId) ?? "";
        if (requested.get(threadId) !== key) loadExecution(threadId, key);
        if (!requestedCatalogs.has(providerId)) loadCatalog(providerId);
        const entry = executions.get(threadId);
        if (entry)
          render(
            icon,
            link,
            threadId,
            toBadge(entry.execution, catalogs.get(providerId), providerId),
            placement,
          );
      }
      showTooltip();
    };

    schedule.current = () => {
      if (alive && !frame) frame = requestAnimationFrame(sync);
    };

    const touchesSidebar = (node: Node) =>
      node instanceof Element &&
      (node.matches(ICON) ||
        node.querySelector(ICON) !== null ||
        node.closest("[data-sidebar-rename-row]") !== null);

    const observer = new MutationObserver((records) => {
      if (frame) return;
      for (const record of records) {
        if (
          record.type === "attributes"
            ? (record.target as Element).matches(ICON)
            : touchesSidebar(record.target) || [...record.addedNodes].some(touchesSidebar)
        ) {
          schedule.current();
          return;
        }
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-state"],
    });
    schedule.current();

    return () => {
      alive = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.querySelectorAll<HTMLElement>(`[${BADGE}]`).forEach(removeBadge);
      document.querySelectorAll(`[${TIP}]`).forEach((line) => line.remove());
    };
  }, [sdk]);

  useEffect(() => schedule.current(), [threads, executions, catalogs, placement]);

  useEffect(() => {
    const ids = new Set(threads.map((thread) => thread.id));
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify([...executions].filter(([threadId]) => ids.size === 0 || ids.has(threadId))),
    );
  }, [executions]);

  useEffect(() => localStorage.setItem(CATALOG_KEY, JSON.stringify([...catalogs])), [catalogs]);

  return <style>{CSS}</style>;
}

export default definePluginApp((app) => {
  app.slots.experimental_appOverlay({ id: "model-effort-badges", component: ModelEffortBadges });
});
