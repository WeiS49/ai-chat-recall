# AI Chat Recall

一个 Chrome 扩展，用于收藏、标签管理和搜索你的 Gemini、ChatGPT、Claude 对话。

## 功能

- **一键保存** - 自动识别平台，快速收藏当前对话
- **标签系统** - 添加标签、常用标签快捷选择、批量重命名/删除
- **搜索和筛选** - 按标题或标签实时搜索，点击标签快速过滤
- **导入/导出** - JSON 格式备份和恢复书签
- **完全本地** - 所有数据存储在 `chrome.storage.local`，不联网

## 支持平台

| 平台 | URL 匹配 |
|------|----------|
| Gemini | `gemini.google.com` |
| ChatGPT | `chat.openai.com`、`chatgpt.com` |
| Claude | `claude.ai` |

## 安装

1. 下载或克隆本仓库
2. 打开 Chrome，访问 `chrome://extensions/`
3. 开启右上角 **开发者模式**
4. 点击 **加载已解压的扩展程序**，选择本文件夹

## 使用

1. 打开一个 Gemini / ChatGPT / Claude 对话页面
2. 点击扩展图标
3. 编辑标题、添加标签，点击 **Save Bookmark**
4. 用搜索栏或点击标签来查找已保存的对话

## 技术栈

- Chrome Extension Manifest V3
- 原生 JS + CSS
- `chrome.storage.local`（无外部依赖）

## 许可

MIT
