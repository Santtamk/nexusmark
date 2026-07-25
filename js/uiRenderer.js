/**
 * NexusMark — UI Renderer Module (Minimalist Book Theme)
 */

export function renderCategoriesNav(categories, activeCategory, countsMap, onSelectCategory) {
  const container = document.getElementById('categoriesNav');
  if (!container) return;

  container.innerHTML = categories.map(cat => {
    const count = cat === 'All Bookmarks' 
      ? Object.values(countsMap).reduce((a, b) => a + b, 0)
      : (countsMap[cat] || 0);
    const isActive = cat === activeCategory;
    return `
      <button class="cat-btn ${isActive ? 'active' : ''}" data-category="${cat}">
        ${cat} <span class="cat-count">(${count})</span>
      </button>
    `;
  }).join('');

  container.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      onSelectCategory(btn.getAttribute('data-category'));
    });
  });
}

export function renderBookmarksGrid(bookmarks, onOpenDetail, showToast) {
  const grid = document.getElementById('bookmarksGrid');
  const countText = document.getElementById('resultsCountText');
  const totalCount = document.getElementById('totalBookmarksCount');

  if (totalCount) totalCount.textContent = bookmarks.length;
  if (countText) countText.textContent = `${bookmarks.length} bookmarks`;

  if (!grid) return;

  if (bookmarks.length === 0) {
    grid.innerHTML = `<div class="no-results-state">No bookmarks found.</div>`;
    return;
  }

  grid.innerHTML = bookmarks.map(bm => `
    <article class="bookmark-card" data-id="${bm.id}" style="--brand-color: ${bm.brandColor || '#111111'};">
      <div class="card-top">
        <div class="card-favicon-box" style="color: var(--brand-color); border-color: var(--brand-color);">
          ${bm.faviconLetter}
        </div>
        <div class="card-header-info">
          <span class="card-domain">${bm.domain}</span>
          <h3 class="card-title">${bm.title}</h3>
        </div>
      </div>
      <p class="card-summary">${bm.summary}</p>
      <div class="card-tags">
        ${bm.tags.slice(0, 4).map(tag => `<span class="tag-pill">#${tag}</span>`).join('')}
      </div>
      <div class="card-bottom">
        <span class="vector-sim-badge">Vector AI</span>
        <div class="card-actions">
          <button class="action-btn detail-btn" data-id="${bm.id}">Details</button>
          <button class="action-btn copy-btn" data-url="${bm.url}">Copy URL</button>
          <a href="${bm.url}" target="_blank" class="action-btn launch">Visit ↗</a>
        </div>
      </div>
    </article>
  `).join('');

  grid.querySelectorAll('.detail-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const found = bookmarks.find(b => b.id === btn.getAttribute('data-id'));
      if (found) onOpenDetail(found);
    });
  });

  grid.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      navigator.clipboard.writeText(btn.getAttribute('data-url'));
      showToast('URL Copied');
    });
  });
}

export function openDetailDrawer(bookmark, showToast) {
  const overlay = document.getElementById('detailDrawerOverlay');
  const content = document.getElementById('drawerContent');
  if (!overlay || !content) return;

  const topVectorDims = Array.from(bookmark.vector.slice(0, 12)).map(v => v.toFixed(3));

  content.innerHTML = `
    <h2 style="font-size: 1.5rem; font-weight: 700; margin-bottom: 0.5rem; color: ${bookmark.brandColor || '#111'};">${bookmark.title}</h2>
    <span style="font-family: var(--font-mono); font-size: 0.85rem; color: var(--text-dim); display: block; margin-bottom: 1.5rem;">${bookmark.domain}</span>
    
    <div style="margin-bottom: 1.5rem;">
      <strong>Summary</strong>
      <p style="margin-top: 0.5rem; color: var(--text-muted);">${bookmark.summary}</p>
    </div>

    <div style="margin-bottom: 1.5rem;">
      <strong>Tags</strong>
      <div style="margin-top: 0.5rem; display: flex; gap: 0.5rem; flex-wrap: wrap;">
        ${bookmark.tags.map(t => `<span style="font-size: 0.8rem; background: #f0f0f0; padding: 2px 6px;">#${t}</span>`).join('')}
      </div>
    </div>

    <div style="margin-bottom: 2rem;">
      <strong>Vector Preview</strong>
      <div style="font-family: var(--font-mono); font-size: 0.75rem; color: var(--text-dim); background: #f9f9f9; border: 1px solid #e0e0e0; padding: 1rem; margin-top: 0.5rem; word-break: break-all;">
        [ ${topVectorDims.join(', ')}, ... 372 more ]
      </div>
    </div>

    <div style="display: flex; gap: 1rem;">
      <a href="${bookmark.url}" target="_blank" class="btn btn-primary" style="text-decoration: none;">Visit Website ↗</a>
      <button id="drawerCopyBtn" class="btn btn-secondary">Copy URL</button>
    </div>
  `;

  overlay.classList.remove('hidden');

  document.getElementById('drawerCopyBtn')?.addEventListener('click', () => {
    navigator.clipboard.writeText(bookmark.url);
    showToast('URL Copied');
  });
}

export function showToast(message) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.2s ease';
    setTimeout(() => toast.remove(), 200);
  }, 2000);
}
