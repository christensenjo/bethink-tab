# Bethink Tab Features

Inspired by [tab-out](https://github.com/zarazhangrui/tab-out), but aimed less at tab management and more at creating a calm, personal Chrome New Tab experience that surfaces timely information and useful tools.

## Product Direction

- Start with a self-contained Chrome extension MVP rather than a localhost companion service.
- Favor local UI, local state, and bundled assets first.
- Add external integrations only after the dashboard foundation feels solid and the required auth/permissions are clear.

## 1. Features That Are Straightforward And Can Be Built Immediately

These are mostly self-contained UI and local-state features that can be implemented without third-party auth or a backend.

### Extension foundation

- Build the first version as a Manifest V3 Chrome extension with a New Tab override.
- Reuse the existing Vite app as the primary UI surface, but replace the starter content with the custom dashboard.
- Add local persistence for preferences such as theme, zen mode, and quicklinks.

### Greeting and date

- Header title: `Good morning`, `Good afternoon`, or `Good evening` based on local time.
- Subtitle: formatted current date, such as `Monday, April 13`.
- No external dependency required.

### Inspiring visuals from bundled assets

- Create a visual panel using repo-shipped images, gradients, or illustrations.
- Support random rotation on each new tab open, or a daily-rotating image selection.
- Keep this local-first for the MVP; remote image sources can come later.

### Quicklinks, manual-first

- Add a quicklinks section with pinned personal links.
- Allow a small default set plus custom user-managed links.
- Persist order and enabled/disabled state locally.
- This should ship before any Chrome tab-group suggestions.

### Zen mode

- Add a control near the visual area to hide all supporting panels.
- In zen mode, center and enlarge the visual area so the page becomes a calmer focal screen.
- Persist the last-used zen mode state locally.

### Color theming

- Add a small set of themes:
  - mindful gradients
  - minimalist solid colors
- Apply theme tokens across the full layout so the page feels intentional rather than widget-like.
- Persist the selected theme locally.

### Layout foundation

- Build a responsive dashboard shell with clear zones for:
  - greeting/date
  - hero visual
  - quicklinks
  - future data widgets
- Treat this as prerequisite work for every other feature.

## 2. Features That Will Require More Integration Or Questions To Be Answered

These features depend on external APIs, auth, browser permissions, or product decisions that should be resolved before implementation.

### Quicklinks from recent tab groups

- Potentially useful, but this shifts the product closer to browser-state awareness.
- Questions to answer:
  - Should the extension read Chrome tabs and tab groups at all?
  - What qualifies as a suggested link or recent group?
  - Is this a passive suggestion area, or something interactive?
- Likely requires Chrome tab permissions and a clear UX for recency/grouping.

### `mymind.com` visual source

- Desired outcome: rotate visuals from `mymind.com` instead of only local assets.
- Questions to answer:
  - Is there a usable API, export flow, or feed to source these images?
  - Does the auth model fit inside a Chrome extension?
  - Does Chrome extension CSP allow the required remote image loading pattern?
- If direct integration is not viable, fallback could be manual export/import.

### Today's NBA games

- Desired outcome: show upcoming games for followed teams, plus optional live score info.
- Questions to answer:
  - What data source should be used?
  - Which teams should be followed?
  - Should this be schedule-only, or live-scoring as well?
  - How often should it refresh?
- Once a source is selected, the widget itself should be straightforward.

### AI chat / OpenClaw / Telegram

- This is not one feature yet; it is a set of possible directions.
- Possible implementations:
  - embedded AI chat directly in the New Tab UI
  - quick message composer that sends to Telegram
  - direct bridge to the OpenClaw agent
- Questions to answer:
  - Which of these is the real MVP?
  - Where should secrets or tokens live?
  - Does this require a local companion service or remote endpoint?
- This should be narrowed before implementation begins.

### TODO section with calendar, email, and task sync

- This is a multi-source productivity widget, not a single integration.
- Potential subfeatures:
  - upcoming calendar events
  - unread email count or summary
  - synced task list from OpenClaw or iPhone-managed tasks
- Questions to answer:
  - What is the source of truth for tasks?
  - Which calendar/email provider should be supported first?
  - Is this read-only, or can tasks be managed from the New Tab page?
- Best implemented as separate milestones rather than a single all-in-one feature.

### Spotify now playing controls

- Desired outcome: show current track and optionally provide playback controls.
- Questions to answer:
  - Is display-only enough, or are play/pause/skip controls required?
  - Which playback scopes are acceptable?
  - How should OAuth and token refresh be handled in the extension?
- Requires Spotify auth and active-device assumptions.

## Initial Implementation Sequence

1. Convert the existing Vite app into a Manifest V3 Chrome extension with a New Tab override.
2. Replace the starter UI with the dashboard shell, greeting/date, bundled visual area, manual quicklinks, zen mode, and theming.
3. Add local persistence for preferences and dashboard state.
4. Evaluate integrations one by one, starting with the lowest-friction data source.
5. Split larger integration work into separate tracks: sports, AI/agent, productivity sync, and Spotify.

## Integration Planning Notes

For each future integration, document the following before implementation:

- external system or API
- required auth or secret handling
- Chrome permissions needed
- refresh/sync behavior
- fallback UX when the integration is unavailable
