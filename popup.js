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
  quickTags: document.getElementById('quickTags'),
  saveBtn: document.getElementById('saveBtn'),
  searchInput: document.getElementById('searchInput'),
  activeFilter: document.getElementById('activeFilter'),
  filterLabel: document.getElementById('filterLabel'),
  clearFilter: document.getElementById('clearFilter'),
  bookmarksList: document.getElementById('bookmarksList'),
  emptyState: document.getElementById('emptyState'),
  exportBtn: document.getElementById('exportBtn'),
  importBtn: document.getElementById('importBtn'),
  fileInput: document.getElementById('fileInput'),
  manageTagsBtn: document.getElementById('manageTagsBtn'),
  tagModal: document.getElementById('tagModal'),
  closeModal: document.getElementById('closeModal'),
  tagList: document.getElementById('tagList'),
  noTags: document.getElementById('noTags')
};

// State
let currentTab = null;
let currentPlatform = null;
let bookmarks = [];
let activeTagFilter = null;
let selectedQuickTags = new Set();

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
  await loadBookmarks();
  await checkCurrentTab();
  setupEventListeners();
  renderQuickTags();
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

// Get all unique tags with counts
function getAllTags() {
  const tagCounts = {};
  bookmarks.forEach(b => {
    b.tags.forEach(tag => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });
  return tagCounts;
}

// Get most used tags (top 5)
function getTopTags(limit = 5) {
  const tagCounts = getAllTags();
  return Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag]) => tag);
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
  elements.clearFilter.addEventListener('click', clearTagFilter);
  elements.exportBtn.addEventListener('click', handleExport);
  elements.importBtn.addEventListener('click', () => elements.fileInput.click());
  elements.fileInput.addEventListener('change', handleImport);
  elements.manageTagsBtn.addEventListener('click', openTagModal);
  elements.closeModal.addEventListener('click', closeTagModal);
  elements.tagModal.addEventListener('click', (e) => {
    if (e.target === elements.tagModal) closeTagModal();
  });
}

// Render quick tags for selection
function renderQuickTags() {
  const topTags = getTopTags();
  elements.quickTags.replaceChildren();

  if (topTags.length === 0) return;

  topTags.forEach(tag => {
    const btn = document.createElement('button');
    btn.className = 'quick-tag';
    btn.textContent = tag;
    btn.addEventListener('click', () => toggleQuickTag(tag, btn));
    elements.quickTags.appendChild(btn);
  });
}

// Toggle quick tag selection
function toggleQuickTag(tag, btn) {
  if (selectedQuickTags.has(tag)) {
    selectedQuickTags.delete(tag);
    btn.classList.remove('selected');
  } else {
    selectedQuickTags.add(tag);
    btn.classList.add('selected');
  }
  updateTagsInput();
}

// Update tags input with selected quick tags
function updateTagsInput() {
  const currentTags = elements.tagsInput.value
    .split(',')
    .map(t => t.trim())
    .filter(t => t && !selectedQuickTags.has(t));

  const allTags = [...selectedQuickTags, ...currentTags];
  elements.tagsInput.value = allTags.join(', ');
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
  renderQuickTags();

  // Clear inputs and selections
  elements.titleInput.value = '';
  elements.tagsInput.value = '';
  selectedQuickTags.clear();
  elements.quickTags.querySelectorAll('.quick-tag').forEach(btn => {
    btn.classList.remove('selected');
  });

  // Visual feedback
  elements.saveBtn.textContent = 'Saved!';
  setTimeout(() => {
    elements.saveBtn.textContent = 'Save Bookmark';
  }, 1500);
}

// Handle search
function handleSearch() {
  activeTagFilter = null;
  elements.activeFilter.classList.add('hidden');
  renderBookmarks(elements.searchInput.value.trim().toLowerCase());
}

// Filter by tag (click on tag)
function filterByTag(tag) {
  activeTagFilter = tag;
  elements.searchInput.value = '';
  elements.activeFilter.classList.remove('hidden');
  elements.filterLabel.textContent = `Filter: ${tag}`;
  renderBookmarks();
}

// Clear tag filter
function clearTagFilter() {
  activeTagFilter = null;
  elements.activeFilter.classList.add('hidden');
  renderBookmarks();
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

  // Platform tag (not clickable for filter)
  const platformTag = document.createElement('span');
  platformTag.className = 'tag platform-tag';
  platformTag.textContent = bookmark.platform;
  tagsDiv.appendChild(platformTag);

  // User tags (clickable for filter)
  bookmark.tags.forEach(tag => {
    const tagSpan = document.createElement('span');
    tagSpan.className = 'tag';
    tagSpan.textContent = tag;
    tagSpan.addEventListener('click', (e) => {
      e.stopPropagation();
      filterByTag(tag);
    });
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
  copyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handleCopy(bookmark.url);
  });
  actionsDiv.appendChild(copyBtn);

  // Delete button
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'action-btn delete-btn';
  deleteBtn.title = 'Delete';
  deleteBtn.textContent = '🗑️';
  deleteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handleDelete(bookmark.id);
  });
  actionsDiv.appendChild(deleteBtn);

  metaDiv.appendChild(actionsDiv);
  li.appendChild(metaDiv);

  // Click to open
  li.addEventListener('click', () => {
    chrome.tabs.create({ url: bookmark.url });
  });

  return li;
}

// Render bookmarks list using safe DOM methods
function renderBookmarks(searchFilter = '') {
  const filtered = bookmarks.filter(b => {
    // Tag filter takes priority
    if (activeTagFilter) {
      return b.tags.includes(activeTagFilter);
    }
    // Search filter
    if (!searchFilter) return true;
    const matchTitle = b.title.toLowerCase().includes(searchFilter);
    const matchTags = b.tags.some(t => t.toLowerCase().includes(searchFilter));
    return matchTitle || matchTags;
  });

  // Clear existing list
  elements.bookmarksList.replaceChildren();

  if (filtered.length === 0) {
    elements.emptyState.classList.remove('hidden');
    if (activeTagFilter) {
      elements.emptyState.textContent = `No bookmarks with tag "${activeTagFilter}".`;
    } else if (searchFilter) {
      elements.emptyState.textContent = 'No bookmarks match your search.';
    } else {
      elements.emptyState.textContent = 'No bookmarks yet. Save your first conversation!';
    }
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
}

// Handle delete
async function handleDelete(id) {
  bookmarks = bookmarks.filter(b => b.id !== id);
  await saveBookmarks();
  renderBookmarks(elements.searchInput.value.trim().toLowerCase());
  renderQuickTags();
}

// Handle export
function handleExport() {
  const data = JSON.stringify({ bookmarks }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `ai-chat-recall-backup-${new Date().toISOString().split('T')[0]}.json`;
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
      const existingUrls = new Set(bookmarks.map(b => b.url));
      const newBookmarks = data.bookmarks.filter(b => !existingUrls.has(b.url));
      bookmarks = [...newBookmarks, ...bookmarks];
      await saveBookmarks();
      renderBookmarks();
      renderQuickTags();
    }
  } catch (err) {
    console.error('Import failed:', err);
  }

  e.target.value = '';
}

// Open tag management modal
function openTagModal() {
  elements.tagModal.classList.remove('hidden');
  renderTagList();
}

// Close tag management modal
function closeTagModal() {
  elements.tagModal.classList.add('hidden');
}

// Render tag list in modal
function renderTagList() {
  const tagCounts = getAllTags();
  const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

  elements.tagList.replaceChildren();

  if (sortedTags.length === 0) {
    elements.noTags.classList.remove('hidden');
    return;
  }

  elements.noTags.classList.add('hidden');

  sortedTags.forEach(([tag, count]) => {
    const item = document.createElement('div');
    item.className = 'tag-item';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'tag-item-name';
    nameSpan.textContent = tag;
    item.appendChild(nameSpan);

    const countSpan = document.createElement('span');
    countSpan.className = 'tag-item-count';
    countSpan.textContent = `${count}`;
    item.appendChild(countSpan);

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'tag-item-actions';

    // Rename button
    const renameBtn = document.createElement('button');
    renameBtn.className = 'tag-action-btn';
    renameBtn.title = 'Rename';
    renameBtn.textContent = '✏️';
    renameBtn.addEventListener('click', () => handleRenameTag(tag));
    actionsDiv.appendChild(renameBtn);

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'tag-action-btn';
    deleteBtn.title = 'Delete';
    deleteBtn.textContent = '🗑️';
    deleteBtn.addEventListener('click', () => handleDeleteTag(tag));
    actionsDiv.appendChild(deleteBtn);

    item.appendChild(actionsDiv);
    elements.tagList.appendChild(item);
  });
}

// Handle rename tag
async function handleRenameTag(oldTag) {
  const newTag = prompt(`Rename "${oldTag}" to:`, oldTag);
  if (!newTag || newTag.trim() === '' || newTag.trim() === oldTag) return;

  const trimmedNew = newTag.trim();

  // Update all bookmarks with this tag
  bookmarks.forEach(b => {
    const index = b.tags.indexOf(oldTag);
    if (index >= 0) {
      // Check if new tag already exists to avoid duplicates
      if (!b.tags.includes(trimmedNew)) {
        b.tags[index] = trimmedNew;
      } else {
        // Remove old tag if new tag already exists (merge)
        b.tags.splice(index, 1);
      }
    }
  });

  await saveBookmarks();
  renderTagList();
  renderQuickTags();
  renderBookmarks();
}

// Handle delete tag
async function handleDeleteTag(tag) {
  if (!confirm(`Delete tag "${tag}" from all bookmarks?`)) return;

  // Remove tag from all bookmarks
  bookmarks.forEach(b => {
    const index = b.tags.indexOf(tag);
    if (index >= 0) {
      b.tags.splice(index, 1);
    }
  });

  await saveBookmarks();
  renderTagList();
  renderQuickTags();

  // Clear filter if deleting the active filter tag
  if (activeTagFilter === tag) {
    clearTagFilter();
  } else {
    renderBookmarks();
  }
}
