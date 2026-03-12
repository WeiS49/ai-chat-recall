# AI Chat Recall

A Chrome extension to bookmark, tag, and search your AI conversations across Gemini, ChatGPT, and Claude.

## Features

- **One-Click Save** - Bookmark the current conversation with auto-detected platform
- **Tag System** - Add tags, quick-select frequent tags, rename/delete tags in bulk
- **Search & Filter** - Real-time search by title or tag, click any tag to filter
- **Import/Export** - Backup and restore bookmarks as JSON
- **100% Local** - All data stored in `chrome.storage.local`, nothing leaves your browser

## Supported Platforms

| Platform | URL Pattern |
|----------|-------------|
| Gemini   | `gemini.google.com` |
| ChatGPT  | `chat.openai.com`, `chatgpt.com` |
| Claude   | `claude.ai` |

## Install

1. Download or clone this repo
2. Open `chrome://extensions/` in Chrome
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** and select this folder

## Usage

1. Navigate to a Gemini, ChatGPT, or Claude conversation
2. Click the extension icon
3. Edit the title, add tags, and click **Save Bookmark**
4. Use the search bar or click tags to find saved conversations

## Tech Stack

- Chrome Extension Manifest V3
- Vanilla JS + CSS
- `chrome.storage.local` (no external dependencies)

## License

MIT
