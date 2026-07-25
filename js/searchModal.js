/**
 * NexusMark — Command Palette Spotlight Search Modal (Cmd+K)
 * Manages modal visibility, debounced search, suggestion chips, and keyboard navigation.
 */

import { searchVectorStore } from './vectorEngine.js';

export class SearchModal {
  constructor(vectorStore, onSelectBookmark, showToast) {
    this.vectorStore = vectorStore;
    this.onSelectBookmark = onSelectBookmark;
    this.showToast = showToast;

    // DOM Elements
    this.overlay = document.getElementById('searchModalOverlay');
    this.input = document.getElementById('modalSearchInput');
    this.resultsList = document.getElementById('modalResultsList');
    this.closeBtn = document.getElementById('closeSearchModalBtn');
    this.triggerBtn = document.getElementById('searchTriggerBtn');
    this.queryChips = document.getElementById('modalQueryChips');

    this.selectedIndex = 0;
    this.currentResults = [];

    this.initEventListeners();
  }

  initEventListeners() {
    // Open trigger click
    if (this.triggerBtn) {
      this.triggerBtn.addEventListener('click', () => this.open());
    }

    // Close button click
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.close());
    }

    // Overlay backdrop click
    if (this.overlay) {
      this.overlay.addEventListener('click', (e) => {
        if (e.target === this.overlay) this.close();
      });
    }

    // Global Cmd+K / Ctrl+K keyboard shortcut
    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        this.toggle();
      } else if (e.key === 'Escape' && !this.overlay.classList.contains('hidden')) {
        this.close();
      }
    });

    // Input search change & keyboard navigation inside modal
    if (this.input) {
      this.input.addEventListener('input', () => this.handleInput());

      this.input.addEventListener('keydown', (e) => {
        if (this.currentResults.length === 0) return;

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.selectedIndex = (this.selectedIndex + 1) % this.currentResults.length;
          this.updateSelectionState();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.selectedIndex = (this.selectedIndex - 1 + this.currentResults.length) % this.currentResults.length;
          this.updateSelectionState();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const selected = this.currentResults[this.selectedIndex];
          if (selected) {
            window.open(selected.url, '_blank');
            this.close();
            this.showToast(`Opened ${selected.title}`);
          }
        } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c') {
          e.preventDefault();
          const selected = this.currentResults[this.selectedIndex];
          if (selected) {
            navigator.clipboard.writeText(selected.url);
            this.showToast(`Copied URL for ${selected.title}`);
          }
        }
      });
    }

    // Suggestion Query Chips
    if (this.queryChips) {
      this.queryChips.addEventListener('click', (e) => {
        const chip = e.target.closest('.query-chip');
        if (chip) {
          const query = chip.getAttribute('data-query');
          if (query && this.input) {
            this.input.value = query;
            this.handleInput();
            this.input.focus();
          }
        }
      });
    }
  }

  toggle() {
    if (this.overlay.classList.contains('hidden')) {
      this.open();
    } else {
      this.close();
    }
  }

  open(initialQuery = '') {
    this.overlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    if (this.input) {
      this.input.value = initialQuery;
      this.input.focus();
      this.handleInput();
    }
  }

  close() {
    this.overlay.classList.add('hidden');
    document.body.style.overflow = '';
  }

  handleInput() {
    const query = this.input.value.trim();
    this.currentResults = searchVectorStore(query, this.vectorStore);
    this.selectedIndex = 0;
    this.renderResults();
  }

  renderResults() {
    if (!this.resultsList) return;

    if (this.currentResults.length === 0) {
      this.resultsList.innerHTML = `
        <div class="no-results-state">
          <h4>No vector matches found</h4>
          <p>Try searching for broader terms.</p>
        </div>
      `;
      return;
    }

    this.resultsList.innerHTML = this.currentResults.map((bm, idx) => `
      <div class="search-result-item ${idx === this.selectedIndex ? 'selected' : ''}" data-index="${idx}">
        <div class="res-left">
          <div class="res-icon" style="color: ${bm.brandColor || '#111'};">${bm.faviconLetter}</div>
          <div class="res-text">
            <div class="res-title">${bm.title}</div>
            <div class="res-summary">${bm.summary}</div>
          </div>
        </div>
        <div class="res-right">
          <span class="res-score-badge">${bm.vectorScore}% Match</span>
        </div>
      </div>
    `).join('');

    // Item click listener
    this.resultsList.querySelectorAll('.search-result-item').forEach(item => {
      item.addEventListener('click', () => {
        const idx = parseInt(item.getAttribute('data-index'), 10);
        const selected = this.currentResults[idx];
        if (selected) {
          window.open(selected.url, '_blank');
          this.close();
          this.showToast(`Opened ${selected.title}`);
        }
      });
    });
  }

  updateSelectionState() {
    const items = this.resultsList.querySelectorAll('.search-result-item');
    items.forEach((item, idx) => {
      if (idx === this.selectedIndex) {
        item.classList.add('selected');
        item.scrollIntoView({ block: 'nearest' });
      } else {
        item.classList.remove('selected');
      }
    });
  }
}
