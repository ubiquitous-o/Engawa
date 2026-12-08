<p align="center"><img src="public/icons/icon128.png" width="96" height="96" alt="Engawa icon"></p>

# Engawa

[日本語](README.md)

An *engawa* is the wooden veranda that runs along the side of a Japanese house. Engawa is a personal Manifest V3 extension that lines up favorites, bookmarks, GitHub pull requests and open tabs in Chrome's side panel.
Favorites simply display one or more folders on the bookmarks bar; the extension never writes to your bookmarks (and never uses pinned tabs). Remove the extension or move to another browser and your bookmarks are untouched. The only things the extension keeps for itself are settings, the GitHub token, the PR list and the favorite↔tab map.

<p align="center"><img src="docs/engawa.gif" width="720" alt="Engawa side panel in action"></p>

## Install

Grab `engawa-vX.Y.Z.zip` from [Releases](https://github.com/ubiquitous-o/Engawa/releases), unzip it, and load the folder with steps 1–2 below.

**[Vivaldi](https://vivaldi.com/) is the recommended browser.** Any Chromium browser works, but Vivaldi lets the side panel go narrower than Chrome's minimum (around 320px) and can hide its tab bar and address bar in its own settings, which gets much closer to the Arc look. In Vivaldi, load the extension from `vivaldi://extensions`.

## Build from source

```bash
npm install
npm run build
```

1. Open `chrome://extensions` and turn on **Developer mode** (top right)
2. **Load unpacked** → pick this repository's `dist/` folder
3. Click the toolbar icon or press **Alt+S** to open the side panel

Favorites have no dedicated folder: pick any folders under the bookmarks bar to "show as favorites". Each chosen folder gets its own section. With nothing picked, the bookmarks bar itself is used. Tile size is adjustable via "Favorites icon size" in the options page.

The Bookmarks section lists the whole tree by default (bookmarks bar, other bookmarks, …). Pick a folder under "Folder shown in Bookmarks" in the options page to list that folder's contents at the top instead.

The extension ID is pinned by the `key` (public key) in `manifest.json` (`lmjcicaaeilbjpcbimnclhafocijlifc`). An unpacked extension normally gets its ID from the folder it was loaded from, so unzipping a release somewhere else and loading it again would count as a different extension and lose your settings; with `key` the ID is the same wherever it is loaded from, so settings, token and favorites folders survive. Chrome loads only one extension per ID at a time, so remove the old copy before loading the new one. `key` is a public key, not a secret, and loading an unpacked extension needs no private key, so there is nothing to manage.

While developing, `npm run dev` (`vite build --watch`) keeps `dist/` up to date; press the reload button on `chrome://extensions` to pick up changes.

To release, bump `version` in `package.json` and push a `v`-prefixed tag; GitHub Actions builds the zip and attaches it to the release. `npm run package` builds the same zip locally into `release/`.

## GitHub integration

1. Create a token. You want every PR you are involved in, so pick a kind that does not make you hand-pick repositories
   - **Classic token** (recommended): on the [new token page](https://github.com/settings/tokens/new) check the **`repo`** scope. It covers your own repositories, every org you belong to, and anything you are invited to later. For orgs with SSO, authorize the token via "Configure SSO" after creating it
   - A fine-grained token also works, but even with "All repositories" it covers a single owner. If your PRs span orgs, use classic
2. Open the extension's options page (gear icon at the top right of the panel), paste the token and save. "Test connection" should return your login
3. Every 5 minutes (configurable) "review requested" and "my PRs" are synced into the side panel

- The token is stored only in `chrome.storage.local`. It never goes into `storage.sync` and never appears in logs
- The PR list lives in `chrome.storage.local`. Nothing is written to bookmarks, so each device needs its own token
- 401 → the badge shows `!` and the panel points you to the options page. 403/429 → the interval doubles until the next successful sync
- For GitHub Enterprise, change the API base URL in the options page to `https://ghe.example.com/api/v3` (you will be asked to grant access to that host)

## Usage

| Action | Result |
| --- | --- |
| Folder button next to "Favorites" / right-click a folder in the tree → Show as favorites | Choose which folders are shown as favorites (click to toggle, several allowed). The tree marks them with ★. Unselecting all falls back to the bookmarks bar |
| Click a favorite tile | Switch to its tab if one exists, otherwise open a new one. Open items show a dot |
| Right-click a favorite | Restore original URL / Close tab / Remove from favorites (moves to Other bookmarks) / Delete |
| Drag a tab or bookmark onto favorites | Add to that folder or reorder. With several folders, right-click "Add to favorites" lists one entry per folder |
| Drag a tab onto the bookmark tree | Drop on a folder to add at the top of it, between rows to add next to them, or on the drop zone below to append to the bookmarks bar |
| Drag a bookmark | Reorder or move into a folder |
| "+" in the Bookmarks header | Create a new folder |
| Right-click a bookmark or folder → Delete | Delete it. In Vivaldi it goes to the Trash (Vivaldi ignores extension deletes of Speed Dial folders, so those are moved to the Trash instead). Right-click the Trash → "Empty trash" |
| Drag a tab, favorite or bookmark out of the panel onto the page | Puts it next to the tab you are viewing and shows both in a split view. Favorites and bookmarks are opened first if they have no tab. Release over the left or right half of the page to choose the side; in Vivaldi, releasing near the top or bottom stacks them vertically (Chrome's split view is side by side only). While dragging, the panel shows where it will land. Right-click → "Unsplit" to undo. Uses Vivaldi's own tab tiling in Vivaldi, and `tabs.createSplit` (Chrome 155+) in Chrome |
| Click a bookmark | Opens in a new tab. If the URL is a favorite, no new tab is added: it opens as that favorite's tab (the tile lights up). Middle-click / Cmd+click opens in the background. Right-click offers "Open in current tab" |
| Double-click a bookmark / right-click → Rename | Rename inline |
| `/` | Focus search |
| `↑` `↓` | Move between items (across sections) |
| `Enter` | Open / toggle folder |
| `←` `→` | Collapse / expand folder |
| `Esc` | Clear search |
| Change the page zoom (Cmd + / Cmd − / Cmd 0) | The zoom level (`110%`, for example) appears briefly at the top right of the panel. Zoom is remembered per site, so it also appears when you move to a site with a different zoom level |

Tabs that belong to a favorite do not appear in the "Tabs" list, just like pinned tabs in Arc. The tile's mark is the only indicator.

The tab list overlaps with Chrome's native vertical tabs, so it can be turned off in the options. Tabs showing a page served from this machine (`localhost`, `*.localhost`, `127.x.x.x`, `[::1]`, `0.0.0.0`) get a badge with the port number (`:5173`, for example).

## Spotify now playing (slit-scan)

The album art of whatever is playing on Spotify fills the space between the end of the tab list and the playback buttons as a vertical slit-scan: the row at the playback position is stretched to fill the spare height, and the artwork rises from bottom to top as the track plays (the same drawing as [StaaaaandBy](https://github.com/ubiquitous-o/StaaaaandBy)). When the list is long and the space left is wider than tall, it switches to a horizontal scan with the artwork moving right to left. Titles that do not fit pause for 2 seconds and then scroll. The bottom of the panel shows the title with previous / play-pause / next buttons.

Choose where the track is read from with "Read from" in the Spotify card of the options page.

### Read from the Spotify app on this Mac (macOS)

Asks the Spotify app directly. Nothing goes to Spotify's servers, so there is no API registration, no sign-in and no rate limit. Only what plays in the app on this Mac is shown.

An extension cannot talk to a Mac app directly, so a small helper (a [native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging) host) is installed once.

1. In the Spotify card of the options page, pick "Spotify app on this Mac" and press **Copy install command**. Paste it into Terminal and press Enter (an extension cannot place files by itself, so this one step needs Terminal; running `bash native-host/install.sh` from the Engawa folder does the same)
2. Restart the browser
3. Press **Check helper** in the options. The first time, macOS asks whether the browser may control Spotify

- The helper is copied to `~/Library/Application Support/Engawa/engawa-spotify-host.py` and registered for each installed Chromium browser (Vivaldi, Chrome, …). Only Engawa's extension ID may use it
- All it does is ask the Spotify app, via AppleScript, for the title, artist, artwork URL and position, and send play / pause / next / previous. It never launches Spotify
- It uses `/usr/bin/python3` (part of the Xcode Command Line Tools). To remove it: `bash native-host/install.sh --uninstall`

### Read from the Spotify Web API

Shows playback on any device. Spotify limits how often it may be called, and going over can block the app for a long time (sometimes hours). While blocked, the reason and the time until the next try are shown under the title.

1. Create your own Spotify app at [developer.spotify.com](https://developer.spotify.com/dashboard) (Web API)
2. Register the redirect URI shown in the Spotify card of Engawa's options (`https://<extension id>.chromiumapp.org/spotify`) in that app
3. Paste the Client ID into the options and press **Connect**

- Sign-in is Authorization Code + PKCE with no client secret. Tokens and the Client ID stay on this device (storage.local) and are only sent to `accounts.spotify.com` and `api.spotify.com`
- Playback state is polled every 5 seconds and at track changes while the panel is visible, whichever device is playing. The buttons act on the playing device and need Premium
- Turn it off with "Show now playing" in the options, and fade the artwork with "Artwork strength"

## Automatic picture-in-picture for Google Meet

Chrome pops Meet out into a picture-in-picture window when you leave its tab and closes it when you come back. Vivaldi never marks a background tab as hidden, so that never fires. Engawa fills the gap.

- While you are on Meet, clicking a tab, favorite or bookmark in Engawa opens Meet's picture-in-picture window just before switching
- Returning to the Meet tab closes it (however you return)
- The window's size is remembered and reused the next time it opens (Meet otherwise resets it to its small default). Its position is remembered too: right after it opens, the extension puts the window back where it was, at the same size (a page cannot set the position itself; this also keeps the size right on another monitor)
- Switching with Ctrl+Tab / Ctrl+Shift+Tab opens it too, as long as focus is in the Meet page or in the Engawa panel (the key press reaches them; verified in Vivaldi. Chrome does not pass this key to pages, so it has no effect there)
- Left-clicking a link inside Meet (in the chat, for example) that opens a new tab opens the window too. Clicks that open in the background (with ⌘ / Ctrl / Shift, or the middle button) do not
- When a Meet call sits in a background tab with no window open, a "Show Meet mini window" button appears at the top of the panel. Press it when the window could not open by itself, for example after a link in another app opened a new tab
- Opening the window needs a real user action, so clicking Vivaldi's own tab bar, or using a shortcut while focus is in the address bar, does not open it
- This uses the `scripting` permission and access to `meet.google.com`; no other site is touched
- After updating the extension, reload any open Meet tab once

### The picture-in-picture log (when the window does not open or stays blank)

Each attempt to open the window leaves one line, shown at the bottom of the options page under "Meet picture-in-picture log". It is the evidence to look at when the window does not open, or opens blank.

**When a line is written**

- When you are on the Meet tab and switch to (or open) another tab from the Engawa panel. Ctrl+Tab with focus in the panel counts too
- When you press the "Show Meet mini window" button in the panel (the line starts with `panel-button`)
- One line per attempt, written 4 seconds after the switch
- Not written: when you are not on Meet, when the window is already open, when you press Ctrl+Tab with focus in the Meet page or click a link inside Meet (the window opens, but the panel is not involved), or when you switch by any means other than Engawa

**Where and how much**

- Only the last 8 lines; older ones are dropped
- Kept in this browser only (`meetPipLog` in `chrome.storage.local`). Not synced, never sent anywhere
- Counts, states and error type names only. Text written by the Meet page is never copied, so no meeting name, participants or URL

**How to read it** (main fields)

| Field | Meaning |
| --- | --- |
| `pip-body=2c/16v/1904x1155` | What is in the window: 2 children of body, 16 videos, window size. `0c` means blank |
| `pretending=yes` | Whether the "pretend to be hidden" state is still on |
| `timeline= t500:2c/36h/+3448-11 …` | At 0.5 / 1.5 / 3.5 s after starting: children of body / children of head / elements added and removed so far |
| `pip=…raf:111/main1…` | How many times requestAnimationFrame fired in 3.6 s, in the window / in the Meet page itself. Near 0 for the page means Vivaldi has stopped frames for the background tab |
| `bridged=369` | Callbacks run from the window's frames in place of the stalled ones (total since the Meet tab was loaded) |
| `asked=height:528,width:300` `requests=1` | The options Meet asked for (option names and numeric values only), and how many times it asked |
| `errors=[…]` | Errors in the Meet page and the window during the first 3.8 s (up to 6). Only where and which kind (`error:TypeError`, `console-warn:unknown`, …); the message text is never kept |
| `open=true kind=document` | Whether the window is open after 4 s, and which kind (`document` is Meet's own window, `video` is the single-video fallback) |
| `activation=true/true` | Whether there was user activation when starting / after 4 s |
| `steps: … opened-by=pretend-hidden open-ms=78` | The steps tried, which one opened the window, and how long it took (ms) |

The detailed measurements (element counts, frame counts, error counting) run only for 3.8 s after an attempt starts. Otherwise they do nothing.

**Why the window can be blank, and what Engawa does**: Vivaldi does not mark a background tab as hidden, yet it can stop its animation frames (seen in a meeting with many participants). Meet schedules the work that fills the window on those frames, so without them the window stays blank. While the window is open, Engawa runs the Meet page's scheduled callbacks from the window's own frames. To do that it wraps the Meet page's `requestAnimationFrame` from the start (normally it just passes calls through to the browser).

## Appearance

The "Background" card in the options page builds an Arc-style background.

- **Presets**: Dusk / Engawa (green × brown) / Ocean / Sunset / Lavender / Moss / Slate. The **+** at the end saves the current look (colors, angle, intensity, grain) under a name; hover a saved preset and hit × to delete it
- **Type**: two-color gradient or a single color
- **Colors**: start and end via color pickers; **angle** from 0 to 360°
- **Intensity**: how much color is mixed into the white (or, in dark mode, black) base
- **Grain**: Arc-like texture, drawn with an SVG noise filter, so no image assets are shipped
- The options page itself uses the same background, so you can tune it live

The accent color (selection rings, badges) is chosen separately. Light/dark follows the OS.

## Rounding the page corners in Vivaldi

For when the window is rounded but the page inside is square. This is done in Vivaldi, not in Engawa.

1. Settings → Themes → Editor → "Colors" tab → Coloring Mode: pick **Unified**. The page corners are only cut round in this unified design
2. In the editor's "Settings" tab, set "Corner Rounding" (maximum 14)
3. To go beyond 14, load [vivaldi-custom-css/engawa-corners.css](vivaldi-custom-css/engawa-corners.css) as custom CSS
   1. Turn on "Allow CSS modifications" in `vivaldi://experiments`
   2. Settings → Appearance → Custom UI Modifications → "Select Folder…", and pick this repository's `vivaldi-custom-css/` folder
   3. Restart Vivaldi

   Change the radius with `--radius` in the file (20px by default) and keep `--radiusHalf` at half of it, then restart. Input fields and buttons use the same value, so they change too. To undo, clear the folder setting

The same file carries two more tweaks.

- Even 7px margins on all four sides of the page (Vivaldi's unified design is tighter on the left and top)
- The address field that pops up when the address bar is hidden is centred on the page area instead of the whole window: beside the side panel when it is open, across the window when it is not

[engawa-hide-titlebar.css](vivaldi-custom-css/engawa-hide-titlebar.css) in the same folder is a separate tweak: with Vivaldi's auto-hide UI, it stops the title bar strip from sliding in at the top edge. The macOS window buttons cannot be removed, so they still appear on their own when you reach the top edge. Drag the window by an invisible 14px strip along the top. Remove just this file if you do not want it

## Chrome limitations

- **The tab strip and the address bar cannot be hidden by an extension.** Chrome's native vertical tabs feature removes the horizontal tab strip, nothing more. Vivaldi can hide both in its settings
- **Chrome sets the side panel's minimum width** (around 320px). An extension cannot make it narrower. Use "Compact mode" in the options to fit more into the same width. Vivaldi allows a narrower panel

## Layout

```
vivaldi-custom-css/        # custom CSS for Vivaldi (rounded page corners); not part of the extension
src/
  manifest.json
  background/index.ts     # startup, alarms, message handling
  background/github.ts    # GitHub search API, PR folder diff sync, badge, notifications
  background/favorites.ts # favorite ↔ tab map (storage.session) and URL matching
  sidepanel/              # side panel UI (Preact)
  options/                # options page
  shared/                 # types, storage, messages, bookmark helpers
scripts/gen-icons.mjs     # generates the icon PNGs (npm run icons)
```

Manifest V3 / TypeScript / Vite / Preact. No external servers; the only network destination is the GitHub API.
