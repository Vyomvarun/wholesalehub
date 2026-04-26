/*
 * categoryFilter.js
 * Handles category chip state and theme updates for the products sidebar.
 */

const CategoryFilter = (() => {
  const CATEGORY_STYLES = {
    Electronics: { color: '#6B8E23', lightColor: '#F0FDF4', icon: '💻' },
    Fashion: { color: '#84CC16', lightColor: '#F7FEE7', icon: '👕' },
    Kitchen: { color: '#65A30D', lightColor: '#F0FDF4', icon: '🍳' },
    Sports: { color: '#9ACD32', lightColor: '#F7FEE7', icon: '⚽' },
    Kids: { color: '#F59E0B', lightColor: '#FFF7ED', icon: '🧸' },
    Men: { color: '#6B8E23', lightColor: '#F0FDF4', icon: '👔' },
    Women: { color: '#84CC16', lightColor: '#F7FEE7', icon: '👜' },
  };

  const DEFAULT_THEME = {
    color: '#6B8E23',
    lightColor: '#F0FDF4',
  };

  function getCategoryMeta(categoryName) {
    return CATEGORY_STYLES[categoryName] || {
      color: DEFAULT_THEME.color,
      lightColor: DEFAULT_THEME.lightColor,
      icon: '📦',
    };
  }

  function applyTheme(selectedCategories) {
    let theme = DEFAULT_THEME;

    if (selectedCategories.length === 1) {
      const categoryTheme = getCategoryMeta(selectedCategories[0]);
      theme = {
        color: categoryTheme.color,
        lightColor: categoryTheme.lightColor,
      };
    }

    document.documentElement.style.setProperty('--primary-color', theme.color);
    document.documentElement.style.setProperty('--primary-light', theme.lightColor);
  }

  function updateItemState(item, isChecked) {
    if (!item) return;
    item.classList.toggle('checked', isChecked);
  }

  function getSelectedCategories() {
    return [...document.querySelectorAll('.category-filter-item input[type="checkbox"]:checked')]
      .map((checkbox) => checkbox.value);
  }

  function refreshStates() {
    document.querySelectorAll('.category-filter-item').forEach((item) => {
      const checkbox = item.querySelector('input[type="checkbox"]');
      updateItemState(item, Boolean(checkbox?.checked));
    });

    applyTheme(getSelectedCategories());
  }

  function handleCategoryChange(event) {
    updateItemState(event.target.closest('.category-filter-item'), event.target.checked);
    applyTheme(getSelectedCategories());
  }

  function handleItemClick(event) {
    if (event.target.tagName === 'INPUT') return;
    const checkbox = event.currentTarget.querySelector('input[type="checkbox"]');
    if (!checkbox) return;

    checkbox.checked = !checkbox.checked;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function bindCategoryItems() {
    document.querySelectorAll('.category-filter-item').forEach((item) => {
      if (item.dataset.bound === 'true') return;

      const checkbox = item.querySelector('input[type="checkbox"]');
      if (checkbox) {
        checkbox.addEventListener('change', handleCategoryChange);
      }
      item.addEventListener('click', handleItemClick);
      item.dataset.bound = 'true';
    });

    refreshStates();
  }

  function clearAllCategories() {
    document.querySelectorAll('.category-filter-item input[type="checkbox"]').forEach((checkbox) => {
      checkbox.checked = false;
    });
    refreshStates();
  }

  function selectCategory(categoryName) {
    const checkbox = document.querySelector(
      `.category-filter-item input[type="checkbox"][value="${categoryName}"]`
    );

    if (!checkbox) return false;
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function init() {
    bindCategoryItems();
  }

  return {
    init,
    getSelectedCategories,
    clearAllCategories,
    selectCategory,
    getCategoryMeta,
    refreshStates,
  };
})();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => CategoryFilter.init());
} else {
  CategoryFilter.init();
}
