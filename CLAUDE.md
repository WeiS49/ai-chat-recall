# Gemini Recall - Chrome Extension

## 项目目标
本地书签管理器，用于保存、标签和搜索 Gemini/ChatGPT/Claude 对话链接。

## 核心约束
- **不注入 DOM** - 使用 Browser Action Popup，避免页面更新导致功能失效
- **100% 本地存储** - 使用 chrome.storage.local，无外部服务器
- **Manifest V3** - 现代 Chrome 扩展标准

## 技术栈
- Chrome Extension (Manifest V3)
- Vanilla JS + CSS (或 Tailwind CDN)
- chrome.storage.local

## 数据结构
```json
{
  "bookmarks": [{
    "id": "crypto.randomUUID()",
    "url": "https://gemini.google.com/app/xxx",
    "title": "对话标题",
    "tags": ["tag1", "tag2"],
    "platform": "gemini|chatgpt|claude",
    "timestamp": 1706688000000
  }]
}
```

## 文件结构
```
├── manifest.json
├── popup.html
├── popup.css
├── popup.js
└── icons/
```

## 核心功能
1. **Quick Save** - 一键保存当前对话，自动识别平台
2. **Search & Filter** - 按标题/标签实时搜索
3. **管理** - 复制链接、删除书签、导出/导入

## Git Workflow
版本管理策略：

| 版本 | 里程碑 |
|------|--------|
| v0.1 | 基础框架 - manifest + popup 骨架 |
| v0.2 | Quick Save 功能完成 |
| v0.3 | 搜索和列表展示 |
| v0.4 | 编辑/删除/复制功能 |
| v1.0 | MVP 完成，导入导出 |

提交规范：
- `feat:` 新功能
- `fix:` 修复
- `docs:` 文档
- `style:` 样式调整
