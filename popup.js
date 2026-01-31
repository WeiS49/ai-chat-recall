// Platform detection patterns
const PLATFORMS = {
  gemini: {
    pattern: /gemini\.google\.com/,
    name: 'gemini'
  },
  chatgpt: {
    pattern: /chat\.openai\.com|chatgpt\.com/,
    name: 'chatgpt'
  },
  claude: {
    pattern: /claude\.ai/,
    name: 'claude'
  }
};

// DOM Elements
const elements = {
  saveSection: document.getElementById('saveSection'),
  notSupported: document.getElementById('notSupported'),
  platformBadge: document.getElementById('platformBadge'),
  titleInput: document.getElementById('titleInput'),
  tagsInput: document.getElementById('tagsInput'),
  saveBtn: document.getElementById('saveBtn'),
  searchInput: document.getElementById('searchInput'),
  bookmarksList: document.getElementById('bookmarksList'),
  emptyState: document.getElementById('emptyState'),
  exportBtn: document.getElementById('exportBtn'),
  importBtn: document.getElementById('importBtn'),
  fileInput: document.getElementById('fileInput')
};

// State
let currentTab = null;
let currentPlatform = null;
let bookmarks = [];

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
  await loadBookmarks();
  await checkCurrentTab();
  setupEventListeners();
  renderBookmarks();
}

// Load bookmarks from storage
async function loadBookmarks() {
  const result = await chrome.storage.local.get('bookmarks');
  bookmarks = result.bookmarks || [];
}

// Save bookmarks to storage
async function saveBookmarks() {
  await chrome.storage.local.set({ bookmarks });
}

// Check current tab and show appropriate UI
async function checkCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTab = tab;

  // Detect platform
  for (const [key, platform] of Object.entries(PLATFORMS)) {
    if (platform.pattern.test(tab.url)) {
      currentPlatform = platform.name;
      break;
    }
  }

  if (currentPlatform) {
    elements.saveSection.classList.remove('hidden');
    elements.notSupported.classList.add('hidden');
    elements.platformBadge.textContent = currentPlatform;
    elements.platformBadge.className = `platform-badge ${currentPlatform}`;
    elements.titleInput.value = tab.title || '';
  } else {
    elements.saveSection.classList.add('hidden');
    elements.notSupported.classList.remove('hidden');
  }
}

// Setup event listeners
function setupEventListeners() {
  elements.saveBtn.addEventListener('click', handleSave);
  elements.searchInput.addEventListener('input', handleSearch);
  elements.exportBtn.addEventListener('click', handleExport);
  elements.importBtn.addEventListener('click', () => elements.fileInput.click());
  elements.fileInput.addEventListener('change', handleImport);
}

// Handle save bookmark
async function handleSave() {
  const title = elements.titleInput.value.trim();
  if (!title) {
    elements.titleInput.focus();
    return;
  }

  const tags = elements.tagsInput.value
    .split(',')
    .map(t => t.trim())
    .filter(t => t);

  const bookmark = {
    id: crypto.randomUUID(),
    url: currentTab.url,
    title,
    tags,
    platform: currentPlatform,
    timestamp: Date.now()
  };

  // Check for duplicate URL
  const existingIndex = bookmarks.findIndex(b => b.url === bookmark.url);
  if (existingIndex >= 0) {
    bookmarks[existingIndex] = bookmark;
  } else {
    bookmarks.unshift(bookmark);
  }

  await saveBookmarks();
  renderBookmarks();

  // Clear inputs
  elements.titleInput.value = '';
  elements.tagsInput.value = '';

  // Visual feedback
  elements.saveBtn.textContent = 'Saved!';
  setTimeout(() => {
    elements.saveBtn.textContent = 'Save Bookmark';
  }, 1500);
}

// Handle search
function handleSearch() {
  renderBookmarks(elements.searchInput.value.trim().toLowerCase());
}

// Create a bookmark list item using safe DOM methods
function createBookmarkItem(bookmark) {
  const li = document.createElement('li');
  li.className = 'bookmark-item';
  li.dataset.id = bookmark.id;
  li.dataset.url = bookmark.url;

  // Title
  const titleDiv = document.createElement('div');
  titleDiv.className = 'bookmark-title';
  titleDiv.textContent = bookmark.title;
  li.appendChild(titleDiv);

  // Meta container
  const metaDiv = document.createElement('div');
  metaDiv.className = 'bookmark-meta';

  // Tags container
  const tagsDiv = document.createElement('div');
  tagsDiv.className = 'bookmark-tags';

  // Platform tag
  const platformTag = document.createElement('span');
  platformTag.className = 'tag';
  platformTag.textContent = bookmark.platform;
  tagsDiv.appendChild(platformTag);

  // User tags
  bookmark.tags.forEach(tag => {
    const tagSpan = document.createElement('span');
    tagSpan.className = 'tag';
    tagSpan.textContent = tag;
    tagsDiv.appendChild(tagSpan);
  });

  metaDiv.appendChild(tagsDiv);

  // Actions container
  const actionsDiv = document.createElement('div');
  actionsDiv.className = 'bookmark-actions';

  // Copy button
  const copyBtn = document.createElement('button');
  copyBtn.className = 'action-btn copy-btn';
  copyBtn.title = 'Copy link';
  copyBtn.textContent = '📋';
  actionsDiv.appendChild(copyBtn);

  // Delete button
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'action-btn delete-btn';
  deleteBtn.title = 'Delete';
  deleteBtn.textContent = '🗑️';
  actionsDiv.appendChild(deleteBtn);

  metaDiv.appendChild(actionsDiv);
  li.appendChild(metaDiv);

  // Add click handler
  li.addEventListener('click', (e) => {
    if (e.target.classList.contains('copy-btn')) {
      handleCopy(bookmark.url);
    } else if (e.target.classList.contains('delete-btn')) {
      handleDelete(bookmark.id);
    } else {
      chrome.tabs.create({ url: bookmark.url });
    }
  });

  return li;
}

// Render bookmarks list using safe DOM methods
function renderBookmarks(filter = '') {
  const filtered = bookmarks.filter(b => {
    if (!filter) return true;
    const matchTitle = b.title.toLowerCase().includes(filter);
    const matchTags = b.tags.some(t => t.toLowerCase().includes(filter));
    return matchTitle || matchTags;
  });

  // Clear existing list
  elements.bookmarksList.replaceChildren();

  if (filtered.length === 0) {
    elements.emptyState.classList.remove('hidden');
    elements.emptyState.textContent = filter
      ? 'No bookmarks match your search.'
      : 'No bookmarks yet. Save your first conversation!';
    return;
  }

  elements.emptyState.classList.add('hidden');

  // Create and append bookmark items using safe DOM methods
  filtered.forEach(bookmark => {
    const item = createBookmarkItem(bookmark);
    elements.bookmarksList.appendChild(item);
  });
}

// Handle copy link
async function handleCopy(url) {
  await navigator.clipboard.writeText(url);
  // Could add visual feedback here
}

// Handle delete
async function handleDelete(id) {
  bookmarks = bookmarks.filter(b => b.id !== id);
  await saveBookmarks();
  renderBookmarks(elements.searchInput.value.trim().toLowerCase());
}

// Handle export
function handleExport() {
  const data = JSON.stringify({ bookmarks }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `gemini-recall-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();

  URL.revokeObjectURL(url);
}

// Handle import
async function handleImport(e) {
  const file = e.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const data = JSON.parse(text);

    if (data.bookmarks && Array.isArray(data.bookmarks)) {
      // Merge with existing, avoiding duplicates by URL
      const existingUrls = new Set(bookmarks.map(b => b.url));
      const newBookmarks = data.bookmarks.filter(b => !existingUrls.has(b.url));
      bookmarks = [...newBookmarks, ...bookmarks];
      await saveBookmarks();
      renderBookmarks();
    }
  } catch (err) {
    console.error('Import failed:', err);
  }

  // Reset file input
  e.target.value = '';
}
