import "./style.css";

type ThemeId = "dawn" | "paper" | "grove" | "midnight";
type VisualMode = "daily" | "random";

interface QuickLink {
  id: string;
  title: string;
  url: string;
  enabled: boolean;
}

interface AppState {
  theme: ThemeId;
  zenMode: boolean;
  visualMode: VisualMode;
  quicklinks: QuickLink[];
}

interface ThemeOption {
  id: ThemeId;
  label: string;
  note: string;
}

interface VisualScene {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  chip: string;
  colors: [string, string, string, string];
}

const STORAGE_KEY = "bethink-tab:dashboard";
const rootElement = document.querySelector<HTMLDivElement>("#app");

if (!rootElement) {
  throw new Error("Missing #app container.");
}

const app = rootElement;

const themeOptions: ThemeOption[] = [
  { id: "dawn", label: "Dawn", note: "Warm gradient" },
  { id: "paper", label: "Paper", note: "Minimal solid" },
  { id: "grove", label: "Grove", note: "Soft green" },
  { id: "midnight", label: "Midnight", note: "Low light" },
];

const visuals: VisualScene[] = [
  {
    id: "soft-horizon",
    eyebrow: "Local visual",
    title: "Soft Horizon",
    description: "A slow sunrise palette for quiet mornings and cleaner starts.",
    chip: "Warm light",
    colors: ["#f7d5a4", "#f4aab9", "#9ebcff", "#fff4d4"],
  },
  {
    id: "evening-pool",
    eyebrow: "Local visual",
    title: "Evening Pool",
    description: "Cool depth and muted blues when you want the tab to stay out of the way.",
    chip: "Deep blue",
    colors: ["#0b2340", "#355c7d", "#7aa6c2", "#d5ebff"],
  },
  {
    id: "quiet-grove",
    eyebrow: "Local visual",
    title: "Quiet Grove",
    description: "A calmer green scene for focus blocks, reading, and low-noise planning.",
    chip: "Muted green",
    colors: ["#183528", "#48745d", "#92c9a9", "#edf8ee"],
  },
  {
    id: "ember-sky",
    eyebrow: "Local visual",
    title: "Ember Sky",
    description: "A dusk-toned gradient with enough warmth to keep the dashboard personal.",
    chip: "Evening glow",
    colors: ["#2e1f39", "#8e4d64", "#f4a261", "#ffe7c8"],
  },
];

const defaultQuicklinks: QuickLink[] = [
  { id: "gmail", title: "Gmail", url: "https://mail.google.com", enabled: true },
  { id: "calendar", title: "Calendar", url: "https://calendar.google.com", enabled: true },
  { id: "github", title: "GitHub", url: "https://github.com", enabled: true },
  { id: "linear", title: "Linear", url: "https://linear.app", enabled: false },
];

const defaultState: AppState = {
  theme: "dawn",
  zenMode: false,
  visualMode: "daily",
  quicklinks: defaultQuicklinks,
};

let state = loadState();
let activeVisualId = resolveInitialVisualId(state);

document.documentElement.lang = "en";

app.addEventListener("click", handleClick);
app.addEventListener("submit", handleSubmit);

render();

function handleClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null;

  if (!target) {
    return;
  }

  const themedButton = target.closest<HTMLElement>("[data-theme-id]");
  if (themedButton) {
    const nextTheme = themedButton.dataset.themeId as ThemeId;
    if (isThemeId(nextTheme) && nextTheme !== state.theme) {
      state = { ...state, theme: nextTheme };
      persistState();
      render();
    }
    return;
  }

  const visualModeButton = target.closest<HTMLElement>("[data-visual-mode]");
  if (visualModeButton) {
    const nextMode = visualModeButton.dataset.visualMode as VisualMode;
    if (isVisualMode(nextMode) && nextMode !== state.visualMode) {
      state = { ...state, visualMode: nextMode };
      activeVisualId =
        nextMode === "daily" ? getDailyVisual().id : pickRandomVisualId(activeVisualId);
      persistState();
      render();
    }
    return;
  }

  const actionButton = target.closest<HTMLButtonElement>("[data-action]");
  if (!actionButton) {
    return;
  }

  const { action, linkId } = actionButton.dataset;

  switch (action) {
    case "toggle-zen":
      state = { ...state, zenMode: !state.zenMode };
      persistState();
      render();
      return;
    case "shuffle-visual":
      activeVisualId = pickRandomVisualId(activeVisualId);
      render();
      return;
    case "toggle-link":
      if (!linkId) {
        return;
      }
      updateQuicklinks((items) =>
        items.map((item) => (item.id === linkId ? { ...item, enabled: !item.enabled } : item)),
      );
      return;
    case "move-up":
      if (!linkId) {
        return;
      }
      updateQuicklinks((items) => moveQuicklink(items, linkId, -1));
      return;
    case "move-down":
      if (!linkId) {
        return;
      }
      updateQuicklinks((items) => moveQuicklink(items, linkId, 1));
      return;
    case "remove-link":
      if (!linkId) {
        return;
      }
      updateQuicklinks((items) => items.filter((item) => item.id !== linkId));
      return;
    default:
      return;
  }
}

function handleSubmit(event: SubmitEvent) {
  const form = event.target as HTMLFormElement | null;
  if (!form || form.dataset.form !== "quicklink") {
    return;
  }

  event.preventDefault();

  const formData = new FormData(form);
  const rawTitle = String(formData.get("title") ?? "").trim();
  const rawUrl = String(formData.get("url") ?? "").trim();
  const urlField = form.elements.namedItem("url");

  if (urlField instanceof HTMLInputElement) {
    urlField.setCustomValidity("");
  }

  const normalizedUrl = normalizeUrl(rawUrl);
  if (!normalizedUrl) {
    if (urlField instanceof HTMLInputElement) {
      urlField.setCustomValidity("Enter a valid http or https link.");
      urlField.reportValidity();
    }
    return;
  }

  const title = rawTitle || getHostnameLabel(normalizedUrl);

  updateQuicklinks((items) => [
    ...items,
    {
      id: crypto.randomUUID(),
      title,
      url: normalizedUrl,
      enabled: true,
    },
  ]);

  form.reset();
}

function render() {
  const today = new Date();
  const greeting = getGreeting(today);
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(today);
  const visual = getActiveVisual();
  const enabledLinks = state.quicklinks.filter((item) => item.enabled);

  document.documentElement.dataset.theme = state.theme;
  document.title = `${greeting} | Bethink`;

  app.innerHTML = `
    <main class="app-shell ${state.zenMode ? "is-zen" : ""}">
      <div class="dashboard">
        <header class="topbar panel">
          <div class="brand-block">
            <p class="eyebrow">Bethink tab</p>
            <p class="brand-note">Local-first new tab with space for what matters right now.</p>
          </div>
          <div class="topbar-actions" aria-label="Visual controls">
            <div class="segmented-control" role="group" aria-label="Visual rotation mode">
              ${["daily", "random"]
                .map(
                  (mode) => `
                    <button
                      type="button"
                      class="button button-secondary button-compact ${state.visualMode === mode ? "is-selected" : ""}"
                      data-visual-mode="${mode}"
                      aria-pressed="${state.visualMode === mode}"
                    >
                      ${mode === "daily" ? "Daily" : "Random"}
                    </button>
                  `,
                )
                .join("")}
            </div>
            <button type="button" class="button button-secondary button-compact" data-action="shuffle-visual">
              Shuffle visual
            </button>
            <button
              type="button"
              class="button button-secondary button-compact"
              data-action="toggle-zen"
              aria-pressed="${state.zenMode}"
            >
              ${state.zenMode ? "Exit zen" : "Zen mode"}
            </button>
          </div>
        </header>

        <section class="hero-grid">
          <div class="hero-copy">
            <div class="heading-group">
              <p class="eyebrow">New tab reset</p>
              <h1>${escapeHtml(greeting)}</h1>
              <p class="date-line">${escapeHtml(formattedDate)}</p>
              <p class="intro-copy">
                A responsive dashboard shell with a calmer focal visual, manual quicklinks, and room for future widgets.
              </p>
            </div>

            <section class="panel theme-panel" aria-labelledby="theme-heading">
              <div class="section-heading">
                <div>
                  <p class="eyebrow">Theme</p>
                  <h2 id="theme-heading">Choose the page tone</h2>
                </div>
                <p class="section-copy">A small set of intentional palettes, stored locally.</p>
              </div>
              <div class="theme-grid" role="list">
                ${themeOptions
                  .map(
                    (theme) => `
                      <button
                        type="button"
                        class="theme-option button button-secondary ${theme.id === state.theme ? "is-selected" : ""}"
                        data-theme-id="${theme.id}"
                        aria-pressed="${theme.id === state.theme}"
                      >
                        <span class="theme-swatch theme-swatch-${theme.id}" aria-hidden="true"></span>
                        <span>
                          <strong>${escapeHtml(theme.label)}</strong>
                          <span class="theme-note">${escapeHtml(theme.note)}</span>
                        </span>
                      </button>
                    `,
                  )
                  .join("")}
              </div>
            </section>
          </div>

          <article
            class="panel visual-panel"
            style="--visual-a:${visual.colors[0]}; --visual-b:${visual.colors[1]}; --visual-c:${visual.colors[2]}; --visual-d:${visual.colors[3]};"
            aria-label="Featured visual"
          >
            <div class="visual-scene">
              <div class="visual-orb visual-orb-a" aria-hidden="true"></div>
              <div class="visual-orb visual-orb-b" aria-hidden="true"></div>
              <div class="visual-orb visual-orb-c" aria-hidden="true"></div>
              <div class="visual-content">
                <p class="eyebrow">${escapeHtml(visual.eyebrow)}</p>
                <h2>${escapeHtml(visual.title)}</h2>
                <p class="visual-description">${escapeHtml(visual.description)}</p>
                <div class="visual-meta" role="list">
                  <span class="meta-chip">${escapeHtml(visual.chip)}</span>
                  <span class="meta-chip">${state.visualMode === "daily" ? "Daily rotation" : "Random on open"}</span>
                  <span class="meta-chip">${state.zenMode ? "Zen enabled" : "Dashboard view"}</span>
                </div>
              </div>
            </div>
          </article>
        </section>

        <section class="secondary-grid" aria-label="Supporting panels">
          <section class="panel quicklinks-panel" aria-labelledby="quicklinks-heading">
            <div class="section-heading">
              <div>
                <p class="eyebrow">Quicklinks</p>
                <h2 id="quicklinks-heading">Manual-first shortcuts</h2>
              </div>
              <p class="section-copy">Pin a small set, hide what you do not need, and reorder everything locally.</p>
            </div>

            <div class="quicklink-pills" role="list">
              ${
                enabledLinks.length > 0
                  ? enabledLinks
                      .map(
                        (item) => `
                          <a class="quicklink-pill" href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer">
                            <span>${escapeHtml(item.title)}</span>
                            <span class="pill-host">${escapeHtml(getHostnameLabel(item.url))}</span>
                          </a>
                        `,
                      )
                      .join("")
                  : '<p class="empty-state">Enable a few links to keep your start page useful, not crowded.</p>'
              }
            </div>

            <form class="link-form" data-form="quicklink">
              <label>
                <span>Link title</span>
                <input name="title" type="text" maxlength="40" placeholder="Notion" autocomplete="off" />
              </label>
              <label>
                <span>URL</span>
                <input
                  name="url"
                  type="url"
                  inputmode="url"
                  placeholder="https://www.notion.so"
                  required
                  autocomplete="off"
                />
              </label>
              <button type="submit" class="button button-primary">Add link</button>
            </form>

            <ul class="link-manager" role="list">
              ${state.quicklinks
                .map(
                  (item, index) => `
                    <li class="link-row ${item.enabled ? "" : "is-disabled"}">
                      <div class="link-row-copy">
                        <strong>${escapeHtml(item.title)}</strong>
                        <span>${escapeHtml(item.url)}</span>
                      </div>
                      <div class="link-row-actions">
                        <button type="button" class="button button-secondary button-compact" data-action="toggle-link" data-link-id="${item.id}">
                          ${item.enabled ? "Hide" : "Show"}
                        </button>
                        <button
                          type="button"
                          class="button button-secondary button-compact"
                          data-action="move-up"
                          data-link-id="${item.id}"
                          ${index === 0 ? "disabled" : ""}
                        >
                          Up
                        </button>
                        <button
                          type="button"
                          class="button button-secondary button-compact"
                          data-action="move-down"
                          data-link-id="${item.id}"
                          ${index === state.quicklinks.length - 1 ? "disabled" : ""}
                        >
                          Down
                        </button>
                        <button type="button" class="button button-secondary button-compact" data-action="remove-link" data-link-id="${item.id}">
                          Remove
                        </button>
                      </div>
                    </li>
                  `,
                )
                .join("")}
            </ul>
          </section>

          <section class="panel widgets-panel" aria-labelledby="widgets-heading">
            <div class="section-heading">
              <div>
                <p class="eyebrow">Layout foundation</p>
                <h2 id="widgets-heading">Reserved space for future widgets</h2>
              </div>
              <p class="section-copy">The shell leaves room for integrations without making the page feel widget-first.</p>
            </div>

            <div class="widget-list" role="list">
              <article class="widget-slot">
                <p class="widget-label">Sports</p>
                <h3>NBA games</h3>
                <p>Schedule or score surfaces can live here once a source and follow list are defined.</p>
              </article>
              <article class="widget-slot">
                <p class="widget-label">Productivity</p>
                <h3>Calendar and tasks</h3>
                <p>A future panel for synced events, reminders, and the next few things worth seeing.</p>
              </article>
              <article class="widget-slot">
                <p class="widget-label">Listening</p>
                <h3>Now playing</h3>
                <p>Spotify or another player can slot in later without forcing a redesign first.</p>
              </article>
            </div>
          </section>
        </section>
      </div>
    </main>
  `;
}

function updateQuicklinks(updater: (items: QuickLink[]) => QuickLink[]) {
  state = {
    ...state,
    quicklinks: updater([...state.quicklinks]),
  };
  persistState();
  render();
}

function moveQuicklink(items: QuickLink[], linkId: string, direction: -1 | 1) {
  const index = items.findIndex((item) => item.id === linkId);
  const nextIndex = index + direction;

  if (index < 0 || nextIndex < 0 || nextIndex >= items.length) {
    return items;
  }

  const nextItems = [...items];
  const [movedItem] = nextItems.splice(index, 1);
  nextItems.splice(nextIndex, 0, movedItem);
  return nextItems;
}

function loadState(): AppState {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return defaultState;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      theme: isThemeId(parsed.theme) ? parsed.theme : defaultState.theme,
      zenMode: typeof parsed.zenMode === "boolean" ? parsed.zenMode : defaultState.zenMode,
      visualMode: isVisualMode(parsed.visualMode) ? parsed.visualMode : defaultState.visualMode,
      quicklinks: Array.isArray(parsed.quicklinks)
        ? parsed.quicklinks.filter(isQuickLink)
        : defaultState.quicklinks,
    };
  } catch {
    return defaultState;
  }
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function resolveInitialVisualId(currentState: AppState) {
  return currentState.visualMode === "daily" ? getDailyVisual().id : pickRandomVisualId();
}

function getActiveVisual() {
  return visuals.find((item) => item.id === activeVisualId) ?? getDailyVisual();
}

function getDailyVisual() {
  return visuals[getDayOfYear(new Date()) % visuals.length]!;
}

function pickRandomVisualId(excludeId?: string) {
  const candidates = visuals.filter((item) => item.id !== excludeId);
  const source = candidates.length > 0 ? candidates : visuals;
  const randomIndex = Math.floor(Math.random() * source.length);
  return source[randomIndex]!.id;
}

function getDayOfYear(date: Date) {
  const start = new Date(date.getFullYear(), 0, 0);
  const difference = date.getTime() - start.getTime();
  return Math.floor(difference / 86_400_000);
}

function getGreeting(date: Date) {
  const hour = date.getHours();

  if (hour < 12) {
    return "Good morning";
  }

  if (hour < 18) {
    return "Good afternoon";
  }

  return "Good evening";
}

function getHostnameLabel(value: string) {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return value;
  }
}

function normalizeUrl(value: string) {
  if (!value) {
    return null;
  }

  const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;

  try {
    const parsed = new URL(candidate);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && themeOptions.some((option) => option.id === value);
}

function isVisualMode(value: unknown): value is VisualMode {
  return value === "daily" || value === "random";
}

function isQuickLink(value: unknown): value is QuickLink {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as QuickLink;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.url === "string" &&
    typeof candidate.enabled === "boolean"
  );
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
