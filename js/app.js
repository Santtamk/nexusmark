/**
 * NexusMark — Main Bootstrap & Application Orchestrator
 * Connects Vector Engine, UI Renderers, Search Modal, and Local Storage.
 */

import { INITIAL_BOOKMARKS, ALL_CATEGORIES } from './bookmarksData.js';
import { initializeVectorStore, computeEmbedding } from './vectorEngine.js';
import { SearchModal } from './searchModal.js';
import { 
  renderCategoriesNav, 
  renderBookmarksGrid, 
  openDetailDrawer, 
  showToast 
} from './uiRenderer.js';

class NexusMarkApp {
  constructor() {
    this.bookmarks = [];
    this.activeCategory = 'All Bookmarks';
    this.activeSort = 'relevance';
    
    this.searchModal = null;
    
    this.init();
  }

  init() {
    // 1. Load saved bookmarks or fallback to hardcoded initial dataset
    const saved = localStorage.getItem('nexusmark_bookmarks_v1');
    let rawBookmarks = INITIAL_BOOKMARKS;
    
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          rawBookmarks = parsed;
        }
      } catch (e) {
        console.warn('Failed to parse saved bookmarks, using initial defaults.', e);
      }
    }

    // 2. Compute 384-dimensional vectors for all bookmarks
    this.bookmarks = initializeVectorStore(rawBookmarks);

    // 3. Initialize Spotlight Command Palette Search Modal (Cmd+K)
    this.searchModal = new SearchModal(
      this.bookmarks, 
      (selectedBm) => openDetailDrawer(selectedBm, showToast),
      showToast
    );

    // 4. Bind Global Event Listeners
    this.bindEvents();

    // 5. Initial Render
    this.refreshUI();
  }

  bindEvents() {
    // Sort Select dropdown
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        this.activeSort = e.target.value;
        this.refreshUI();
      });
    }

    // Drawer close button
    const closeDrawerBtn = document.getElementById('closeDrawerBtn');
    const drawerOverlay = document.getElementById('detailDrawerOverlay');
    if (closeDrawerBtn && drawerOverlay) {
      closeDrawerBtn.addEventListener('click', () => drawerOverlay.classList.add('hidden'));
      drawerOverlay.addEventListener('click', (e) => {
        if (e.target === drawerOverlay) drawerOverlay.classList.add('hidden');
      });
    }

    // Add Bookmark Modal
    const addBtn = document.getElementById('addBookmarkBtn');
    const addOverlay = document.getElementById('addModalOverlay');
    const closeAddBtn = document.getElementById('closeAddModalBtn');
    const cancelAddBtn = document.getElementById('cancelAddBtn');
    const addForm = document.getElementById('addBookmarkForm');

    if (addBtn && addOverlay) {
      addBtn.addEventListener('click', () => addOverlay.classList.remove('hidden'));
    }
    const closeAddModal = () => addOverlay && addOverlay.classList.add('hidden');

    if (closeAddBtn) closeAddBtn.addEventListener('click', closeAddModal);
    if (cancelAddBtn) cancelAddBtn.addEventListener('click', closeAddModal);

    if (addForm) {
      addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleAddBookmarkSubmit();
        closeAddModal();
      });
    }

    // Vector Engine Stats Modal
    const statsBtn = document.getElementById('statsBtn');
    const statsOverlay = document.getElementById('statsModalOverlay');
    const closeStatsBtn = document.getElementById('closeStatsModalBtn');

    if (statsBtn && statsOverlay) {
      statsBtn.addEventListener('click', () => statsOverlay.classList.remove('hidden'));
    }
    if (closeStatsBtn && statsOverlay) {
      closeStatsBtn.addEventListener('click', () => statsOverlay.classList.add('hidden'));
      statsOverlay.addEventListener('click', (e) => {
        if (e.target === statsOverlay) statsOverlay.classList.add('hidden');
      });
    }
  }

  handleAddBookmarkSubmit() {
    const title = document.getElementById('addTitle').value.trim();
    const url = document.getElementById('addUrl').value.trim();
    const category = document.getElementById('addCategory').value;
    const tagsRaw = document.getElementById('addTags').value;
    const summary = document.getElementById('addSummary').value.trim();

    if (!title || !url || !summary) return;

    let domain = 'web.link';
    try {
      domain = new URL(url).hostname.replace('www.', '');
    } catch (e) {}

    const tags = tagsRaw
      ? tagsRaw.split(',').map(t => t.trim()).filter(Boolean)
      : [category, 'Web'];

    const newBookmark = {
      id: `bm-${Date.now()}`,
      title,
      url,
      domain,
      category,
      tags,
      summary,
      faviconLetter: title.charAt(0).toUpperCase(),
      createdAt: new Date().toISOString().split('T')[0]
    };

    // Vectorize on the fly
    const fullText = `${title} ${domain} ${category} ${tags.join(" ")} ${summary}`;
    newBookmark.vector = computeEmbedding(fullText);

    this.bookmarks.unshift(newBookmark);
    this.saveToLocalStorage();

    // Update vector store reference inside search modal
    this.searchModal.vectorStore = this.bookmarks;

    this.refreshUI();
    showToast(`Vectorized & saved: "${title}"`);

    // Reset form
    document.getElementById('addBookmarkForm').reset();
  }

  saveToLocalStorage() {
    const cleanToSave = this.bookmarks.map(bm => ({
      id: bm.id,
      title: bm.title,
      url: bm.url,
      domain: bm.domain,
      category: bm.category,
      tags: bm.tags,
      summary: bm.summary,
      faviconLetter: bm.faviconLetter,
      createdAt: bm.createdAt
    }));
    localStorage.setItem('nexusmark_bookmarks_v1', JSON.stringify(cleanToSave));
  }

  getFilteredAndSortedBookmarks() {
    let list = [...this.bookmarks];

    // Filter by Category
    if (this.activeCategory !== 'All Bookmarks') {
      list = list.filter(bm => bm.category === this.activeCategory);
    }

    // Sort
    if (this.activeSort === 'title-asc') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else if (this.activeSort === 'newest') {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return list;
  }

  refreshUI() {
    // 1. Calculate counts map
    const countsMap = {};
    this.bookmarks.forEach(bm => {
      countsMap[bm.category] = (countsMap[bm.category] || 0) + 1;
    });

    // 2. Render Category Navigation
    renderCategoriesNav(
      ALL_CATEGORIES, 
      this.activeCategory, 
      countsMap, 
      (selectedCat) => {
        this.activeCategory = selectedCat;
        document.getElementById('currentFilterName').textContent = selectedCat;
        this.refreshUI();
      }
    );

    // 3. Render Bookmarks Grid
    const filteredList = this.getFilteredAndSortedBookmarks();
    renderBookmarksGrid(
      filteredList, 
      (bm) => openDetailDrawer(bm, showToast), 
      showToast
    );
  }
}

// Bootstrap on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  window.nexusMarkApp = new NexusMarkApp();
});
