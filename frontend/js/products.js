/**
 * Products Module
 * Handles product rendering, filtering, and search on the products page.
 */

const Products = {
  allProducts: [],
  filteredProducts: [],
  isWholesaleView: false,
  searchQuery: '',

  /**
   * Initialize the products page
   */
  async init() {
    await this.loadProducts();
    this.renderCategoryFilters();
    this.setupFilters();
    this.setupSearch();
    this.setupWholesaleToggle();
    this.setupSorting();
    this.renderProducts();
  },

  /**
   * Load products from API (with mock fallback)
   */
  async loadProducts() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    // Show loading skeleton
    grid.innerHTML = this.getSkeletonHTML(8);

    try {
      const data = await ApiService.getProducts();
      this.allProducts = data.products || data;
      this.filteredProducts = [...this.allProducts];
    } catch (error) {
      console.error('Error loading products:', error);
      this.allProducts = MockData.products;
      this.filteredProducts = [...this.allProducts];
    }
  },

  /**
   * Render category filter options from the currently loaded product data.
   */
  renderCategoryFilters() {
    const list = document.querySelector('.categories-list');
    if (!list) return;

    const categories = [...new Set(this.allProducts.map(product => product.category).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b));

    list.innerHTML = categories.map((category) => {
      const meta = window.CategoryFilter?.getCategoryMeta(category) || { icon: '📦' };
      return `
        <label class="category-filter-item" data-category="${category}">
          <input type="checkbox" name="category" value="${category}">
          <span class="category-filter-icon">${meta.icon}</span>
          <span class="category-filter-label">${category}</span>
        </label>
      `;
    }).join('');

    if (window.CategoryFilter) {
      CategoryFilter.init();
    }
  },

  /**
   * Render products to the grid
   */
  renderProducts() {
    const grid = document.getElementById('productsGrid');
    const countEl = document.getElementById('productsCount');
    if (!grid) return;

    if (countEl) {
      countEl.innerHTML = `Showing <strong>${this.filteredProducts.length}</strong> of <strong>${this.allProducts.length}</strong> products`;
    }

    if (this.filteredProducts.length === 0) {
      grid.innerHTML = `
        <div class="loading-overlay" style="grid-column: 1 / -1;">
          <div style="font-size: 3rem; opacity: 0.5;">🔍</div>
          <h3>No products found</h3>
          <p style="color: var(--text-muted);">Try adjusting your filters or search terms.</p>
          <button class="btn btn-outline btn-sm" onclick="Products.resetFilters()">Clear Filters</button>
        </div>
      `;
      return;
    }

    grid.innerHTML = this.filteredProducts.map(product => this.getProductCardHTML(product)).join('');

    // Animate cards in
    requestAnimationFrame(() => {
      grid.classList.add('visible');
    });
  },

  /**
   * Generate product card HTML
   * @param {object} product - Product data
   * @returns {string} HTML string
   */
  getProductCardHTML(product) {
    const isAdmin = window.Auth && Auth.isAdmin();
    const revSum = window.Reviews ? Reviews.summary(product.id) : null;
    const rating = (revSum && revSum.count > 0) ? revSum.avg : product.rating;
    const revCount = (revSum && revSum.count > 0) ? revSum.count : (product.reviewCount || 0);
    const stars = this.getStarsHTML(rating);
    const bulkPriceHTML = this.isWholesaleView && product.bulkPricing
      ? `<div class="bulk-pricing">📦 Bulk: From ₹${product.bulkPricing[product.bulkPricing.length - 1].price} (${product.bulkPricing[product.bulkPricing.length - 1].minQty}+ units)</div>`
      : '';

    return `
      <div class="product-card" data-id="${product.id}" data-category="${product.category}">
        <div class="product-image">
          <img src="${product.image}" alt="${product.name}" loading="lazy" onerror="this.src='https://via.placeholder.com/400x400/1E2A4A/A0A0B8?text=Product'">
          <div class="product-badges">
            ${product.discount ? `<span class="badge badge-accent">-${product.discount}%</span>` : ''}
            ${product.inStock === false ? `<span class="badge" style="background:rgba(255,107,107,0.3);color:#FF6B6B;">Out of Stock</span>` : ''}
          </div>
          <button class="wishlist-btn" onclick="event.stopPropagation(); Toast.show('Added to wishlist!', 'success');" aria-label="Add to wishlist">♡</button>
        </div>
        <div class="product-info">
          <div class="product-category">${product.category}</div>
          <h3 class="product-name">
            <a href="${getPagePath('product-detail')}?id=${product.id}">${product.name}</a>
          </h3>
          <div class="product-rating">
            <span class="stars">${stars}</span>
            <span class="rating-count">(${revCount.toLocaleString()})</span>
          </div>
          <div class="product-pricing">
            <span class="price-current">₹${product.price.toFixed(2)}</span>
            ${product.originalPrice ? `<span class="price-original">₹${product.originalPrice.toFixed(2)}</span>` : ''}
            ${product.discount ? `<span class="price-discount">${product.discount}% OFF</span>` : ''}
          </div>
          ${bulkPriceHTML}
          <div class="product-actions">
            <button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); Products.addToCart(${product.id})">
              🛒 Add to Cart
            </button>
            <a href="${getPagePath('product-detail')}?id=${product.id}" class="btn btn-ghost btn-sm">Details</a>
          </div>
        </div>
      </div>
    `;
  },

  /**
   * Generate star rating HTML
   * @param {number} rating - Rating value (0-5)
   * @returns {string} Star HTML
   */
  getStarsHTML(rating) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
      if (i <= Math.floor(rating)) {
        html += '★';
      } else if (i - 0.5 <= rating) {
        html += '★';
      } else {
        html += '☆';
      }
    }
    return html;
  },

  /**
   * Generate skeleton loading HTML
   * @param {number} count - Number of skeleton cards
   * @returns {string} Skeleton HTML
   */
  getSkeletonHTML(count) {
    let html = '';
    for (let i = 0; i < count; i++) {
      html += `
        <div class="product-card">
          <div class="product-image">
            <div class="skeleton" style="width:100%;height:240px;"></div>
          </div>
          <div class="product-info">
            <div class="skeleton" style="width:60%;height:12px;margin-bottom:8px;"></div>
            <div class="skeleton" style="width:90%;height:16px;margin-bottom:6px;"></div>
            <div class="skeleton" style="width:70%;height:16px;margin-bottom:12px;"></div>
            <div class="skeleton" style="width:40%;height:14px;margin-bottom:12px;"></div>
            <div class="skeleton" style="width:50%;height:24px;margin-bottom:16px;"></div>
            <div class="skeleton" style="width:100%;height:36px;border-radius:8px;"></div>
          </div>
        </div>
      `;
    }
    return html;
  },

  /**
   * Add a product to cart by ID
   * @param {number} productId
   */
  addToCart(productId) {
    const product = this.allProducts.find(p => p.id === productId);
    if (product) {
      Cart.addItem(product);
    }
  },

  /**
   * Setup category and price filters
   */
  setupFilters() {
    const filterForm = document.getElementById('filterForm');
    if (!filterForm) return;

    // Category filter checkboxes
    const categoryCheckboxes = filterForm.querySelectorAll('input[name="category"]');
    categoryCheckboxes.forEach(cb => {
      cb.addEventListener('change', () => this.applyFilters());
    });

    // Gender filter checkboxes
    const genderCheckboxes = filterForm.querySelectorAll('input[name="gender"]');
    genderCheckboxes.forEach(cb => {
      cb.addEventListener('change', () => this.applyFilters());
    });

    // Price range inputs
    const minPrice = document.getElementById('minPrice');
    const maxPrice = document.getElementById('maxPrice');
    if (minPrice) minPrice.addEventListener('input', debounce(() => this.applyFilters(), 400));
    if (maxPrice) maxPrice.addEventListener('input', debounce(() => this.applyFilters(), 400));

    // Rating filter radios
    const ratingOptions = filterForm.querySelectorAll('input[name="rating"]');
    ratingOptions.forEach(option => {
      option.addEventListener('change', () => this.applyFilters());
    });

    // Apply button
    const applyBtn = document.getElementById('applyFilters');
    if (applyBtn) applyBtn.addEventListener('click', () => this.applyFilters());
  },

  /**
   * Apply active filters to product list
   */
  applyFilters() {
    const checkedCategories = [...document.querySelectorAll('input[name="category"]:checked')]
      .map(cb => cb.value);
    const checkedGenders = [...document.querySelectorAll('input[name="gender"]:checked')]
      .map(cb => cb.value);
    const minPrice = parseFloat(document.getElementById('minPrice')?.value) || 0;
    const maxPrice = parseFloat(document.getElementById('maxPrice')?.value) || Infinity;
    const minRating = parseFloat(document.querySelector('input[name="rating"]:checked')?.value) || 0;
    const query = this.searchQuery.trim().toLowerCase();

    this.filteredProducts = this.allProducts.filter(product => {
      const matchesCategory = checkedCategories.length === 0 || checkedCategories.includes(product.category);
      const matchesGender = checkedGenders.length === 0 || checkedGenders.includes(product.gender);
      const matchesPrice = product.price >= minPrice && product.price <= maxPrice;
      const productRating = Number(product.rating) || 0;
      const matchesRating = productRating >= minRating;
      const matchesSearch = !query || [
        product.name,
        product.category,
        product.description,
      ]
        .filter(Boolean)
        .some(value => value.toLowerCase().includes(query));

      return matchesCategory && matchesGender && matchesPrice && matchesRating && matchesSearch;
    });

    this.applySorting();
    this.renderProducts();
  },

  /**
   * Setup search functionality
   */
  setupSearch() {
    const searchInputs = document.querySelectorAll('.navbar-search input, #productSearch');
    searchInputs.forEach(input => {
      input.addEventListener('input', debounce((e) => {
        this.searchProducts(e.target.value);
      }, 300));
    });
  },

  /**
   * Search products by name or category
   * @param {string} query - Search query
   */
  searchProducts(query) {
    this.searchQuery = query || '';
    this.applyFilters();
  },

  /**
   * Setup wholesale/retail view toggle
   */
  setupWholesaleToggle() {
    const toggle = document.getElementById('wholesaleToggle');
    if (!toggle) return;

    // Check user role
    const user = Auth.getUser();
    if (user && user.role === 'wholesaler') {
      toggle.checked = true;
      this.isWholesaleView = true;
    }

    toggle.addEventListener('change', (e) => {
      this.isWholesaleView = e.target.checked;
      this.renderProducts();
    });
  },

  /**
   * Setup sorting dropdown
   */
  setupSorting() {
    const sortSelect = document.getElementById('sortProducts');
    if (!sortSelect) {
      return;
    }

    sortSelect.addEventListener('change', () => {
      this.applySorting();
      this.renderProducts();
    });
  },

  /**
   * Apply current sorting to filtered products
   */
  applySorting() {
    const sortSelect = document.getElementById('sortProducts');
    if (!sortSelect) return;

    const sortValue = sortSelect.value;

    switch (sortValue) {
      case 'price-low':
        this.filteredProducts.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        this.filteredProducts.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        this.filteredProducts.sort((a, b) => b.rating - a.rating);
        break;
      case 'discount':
        this.filteredProducts.sort((a, b) => (b.discount || 0) - (a.discount || 0));
        break;
      case 'name-az':
        this.filteredProducts.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        // 'featured' or default keeps original order
        break;
    }
  },

  /**
   * Reset all filters
   */
  resetFilters() {
    // Reset checkboxes
    document.querySelectorAll('input[name="category"]').forEach(cb => cb.checked = false);
    document.querySelectorAll('input[name="gender"]').forEach(cb => cb.checked = false);
    // Reset price
    const minPrice = document.getElementById('minPrice');
    const maxPrice = document.getElementById('maxPrice');
    if (minPrice) minPrice.value = '';
    if (maxPrice) maxPrice.value = '';
    // Reset sort
    const sortSelect = document.getElementById('sortProducts');
    if (sortSelect) sortSelect.value = 'featured';
    // Reset rating
    const allRatings = document.querySelector('input[name="rating"][value="0"]');
    if (allRatings) allRatings.checked = true;
    // Reset search
    this.searchQuery = '';
    document.querySelectorAll('.navbar-search input, #productSearch').forEach(input => {
      input.value = '';
    });
    if (window.CategoryFilter) {
      CategoryFilter.refreshStates();
    }

    this.filteredProducts = [...this.allProducts];
    this.renderProducts();
  },
};

window.Products = Products;
