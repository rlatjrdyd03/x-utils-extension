# Privacy Policy for X Utils

*Last updated: 2026-04-21*

## Overview

X Utils is a browser extension that adds useful features to X (Twitter). This policy explains how the extension handles your data.

## Data Collection

X Utils does not collect any personal data. No user tracking or analytics of any kind is performed, and no personal data is transmitted to any external server.

## Data Accessed

The extension accesses the following data solely to provide its features. Data that persists across sessions is stored via `chrome.storage.sync`.

| Data | Purpose | Stored |
|---|---|---|
| DOM content | Detect posts and inject UI elements | No |
| Post data | Construct quote/FixTweet URLs | No |
| Video media | Download the GIF/video file to your device | No |
| Extension settings | Persist your preferences across sessions | Browser sync storage |

## Network Access

The extension reads video variants from X post responses and temporarily matches them to thumbnails in page memory. The GIF and video download feature fetches media files directly from X's video CDN (`video.twimg.com`). These requests go directly from your browser to X's servers and are not routed through any external server.

## Third-Party Sharing

The extension does not share, sell, or disclose any data to third parties. Data stored via `chrome.storage.sync` may be synced through your browser's account sync service and is subject to your browser vendor's privacy policy.

## Changes to This Policy

Any updates will be reflected on this page with a revised date. Significant changes will also be noted in the extension's release notes.

## Contact

For privacy-related questions, please open an issue on the [GitHub repository](https://github.com/graybearr/x-utils-extension).
