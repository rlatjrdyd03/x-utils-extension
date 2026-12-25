# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Watch mode — rebuilds on file changes
npm run build        # Production build → dist/
npm run typecheck    # TypeScript type check (no emit)
```

After building, load the `dist/` folder as an unpacked extension in `chrome://extensions` (Developer mode on).

There are no test or lint commands configured.

## Architecture

This is a Chrome Manifest V3 extension for X (Twitter) that adds four features: View Quotes, embed link copy, GIF downloads, and video downloads.

**Execution contexts:**

| Context | Entry point | Role |
|---|---|---|
| Page script (MAIN world) | `src/videoSources.ts` | Matches X post metadata to MP4 URLs at document start |
| Content script | `src/content/main.ts` | Injects buttons into X's DOM via mutation observers |
| Service worker | `src/background.ts` | Manages offscreen document lifecycle; routes messages |
| Offscreen document | `src/offscreen/offscreen.ts` | Runs FFmpeg WASM for GIF conversion (isolated context required by MV3) |
| Popup | `src/popup/popup.ts` | Feature toggles and quality settings, persisted to `chrome.storage.sync` |

**GIF conversion message flow** (the most complex part):
1. Content script → background: `CONVERT_GIF`
2. Background creates offscreen doc if needed, forwards `START_CONVERT` via port
3. Offscreen runs FFmpeg WASM, sends progress events back through background to content
4. Content script updates a toast notification with percentage
5. On completion, offscreen sends `GIF_RESULT` (data URL) → background → content → triggers download

**Feature modules** (`src/content/features/`): each feature (`viewQuotes.ts`, `fixTweet.ts`, `gifDownload.ts`, `videoDownload.ts`) exports an `init*()` function called from `main.ts`. All features listen to `chrome.storage.sync` changes to toggle in real-time without page reload.

**Video downloads**

1. The MAIN-world script reads X GraphQL responses from fetch and XHR and caches the highest-bitrate MP4 for each video in memory.
2. GIF and video modules register click handlers with `src/content/utils/downloadButton.ts`, which shares one DOM observer across both features.
3. On a video click, `src/content/utils/download.ts` dispatches `xutils-video-source` on the player. The page script matches its poster or, for a single video without a poster, its post ID.
4. The content script sends `DOWNLOAD_VIDEO` to the service worker. The worker validates the post ID and video.twimg.com MP4 URL before calling `chrome.downloads.download`.

**Build tooling**: `@crxjs/vite-plugin` handles Chrome extension bundling from Vite (auto-injects content scripts, manages manifest). FFmpeg WASM core files are copied from `node_modules` to `dist/` via `vite.config.ts` `copyFilePlugin`.

**CSP**: `wasm-unsafe-eval` is required for FFmpeg WASM execution (set in `manifest.json`).

**Localization**: All UI strings go through `chrome.i18n.getMessage()`. String definitions live in `public/_locales/{en,ko,ja,es,zh_CN,zh_TW}/messages.json`.

**Debug logging**: `src/content/utils/logger.ts` gates all logs behind a `__DEBUG__` compile-time flag (only active during `npm run dev`).
