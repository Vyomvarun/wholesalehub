/**
 * API Service Module
 * Handles all HTTP requests to the backend API.
 * Base URL: http://localhost:5000
 */

const API_BASE_URL = 'http://localhost:5000';

const ApiService = {
  PRODUCTS_DB_KEY: 'wholesalehub_products_db',

  /**
   * Generic fetch wrapper with error handling
   * @param {string} endpoint - API endpoint path
   * @param {object} options - Fetch options (method, body, headers)
   * @returns {Promise<object>} - Parsed JSON response
   */
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;

    const defaultHeaders = {
      'Content-Type': 'application/json',
    };

    // Attach auth token if available
    const token = localStorage.getItem('authToken');
    if (token) {
      defaultHeaders['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    // If body is an object, stringify it
    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    try {
      const response = await fetch(url, config);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new ApiError(
          errorData.message || `HTTP Error ${response.status}`,
          response.status,
          errorData
        );
      }

      return await response.json();
    } catch (error) {
      if (error instanceof ApiError) throw error;

      // Network or other errors — return mock data for demo purposes
      console.warn(`API call to ${endpoint} failed. Using mock data.`, error.message);
      return this.getMockData(endpoint, config.method || 'GET');
    }
  },

  // ---- Products API ----

  normalizeProduct(product = {}, fallbackId = 1) {
    const price = Number(product.price || 0);
    const originalPrice = product.originalPrice ? Number(product.originalPrice) : null;
    const normalizedId = Number(product.id) || fallbackId;
    const images = Array.isArray(product.images)
      ? product.images.map(image => String(image || '').trim()).filter(Boolean)
      : String(product.image || '')
          .split('\n')
          .map(image => image.trim())
          .filter(Boolean);
    const primaryImage = images[0] || 'https://via.placeholder.com/400x400/F2F1EA/636559?text=Product';
    const bulkPricing = Array.isArray(product.bulkPricing)
      ? product.bulkPricing
          .map(tier => ({
            minQty: Number(tier.minQty || 0),
            maxQty: tier.maxQty == null || tier.maxQty === '' ? null : Number(tier.maxQty),
            price: Number(tier.price || 0),
          }))
          .filter(tier => tier.minQty > 0 && tier.price > 0)
      : [];

    return {
      id: normalizedId,
      name: product.name || 'Untitled Product',
      category: product.category || 'General',
      gender: product.gender || 'Unisex',
      role: product.role || 'retailer',
      price,
      originalPrice,
      discount: product.discount ?? (originalPrice && originalPrice > price
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0),
      image: primaryImage,
      images,
      rating: Number(product.rating || 0),
      reviewCount: Number(product.reviewCount || product.numReviews || 0),
      description: product.description || '',
      features: Array.isArray(product.features)
        ? product.features.filter(Boolean)
        : String(product.features || '')
            .split(',')
            .map(feature => feature.trim())
            .filter(Boolean),
      bulkPricing,
      inStock: product.inStock !== false,
      minOrder: Number(product.minOrder || 1),
    };
  },

  getStoredProducts() {
    try {
      const raw = localStorage.getItem(this.PRODUCTS_DB_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.map((product, index) => this.normalizeProduct(product, index + 1))
        : [];
    } catch {
      return [];
    }
  },

  saveStoredProducts(products) {
    localStorage.setItem(
      this.PRODUCTS_DB_KEY,
      JSON.stringify(products.map((product, index) => this.normalizeProduct(product, index + 1)))
    );
  },

  async loadBaseProducts() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/products`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const products = data.products || data;
      return Array.isArray(products) ? products : [];
    } catch (error) {
      console.warn('Unable to fetch products from API. Falling back to mock data.', error.message);
      return MockData.products;
    }
  },

  async ensureProductsCatalog(forceRefresh = false) {
    const storedProducts = this.getStoredProducts();
    if (storedProducts.length) return storedProducts;

    const baseProducts = await this.loadBaseProducts();
    const normalized = baseProducts.map((product, index) => this.normalizeProduct(product, index + 1));
    this.saveStoredProducts(normalized);
    return normalized;
  },

  filterProducts(products, filters = {}) {
    return products.filter(product => {
      const matchesCategory = !filters.category || product.category === filters.category;
      const matchesGender = !filters.gender || product.gender === filters.gender;
      const matchesMin = !filters.minPrice || product.price >= Number(filters.minPrice);
      const matchesMax = !filters.maxPrice || product.price <= Number(filters.maxPrice);
      const matchesSearch = !filters.search || [
        product.name,
        product.category,
        product.description,
        product.gender,
      ]
        .filter(Boolean)
        .some(value => value.toLowerCase().includes(String(filters.search).toLowerCase()));

      return matchesCategory && matchesGender && matchesMin && matchesMax && matchesSearch;
    });
  },

  /**
   * Fetch all products with optional filters
   * GET /api/products?category=xxx&minPrice=xxx&maxPrice=xxx
   */
  async getProducts(filters = {}) {
    const products = await this.ensureProductsCatalog();
    const filtered = this.filterProducts(products, filters);
    return { products: filtered, total: filtered.length };
  },

  /**
   * Fetch single product by ID
   * GET /api/products/:id
   */
  async getProduct(id) {
    const products = await this.ensureProductsCatalog();
    return products.find(product => String(product.id) === String(id)) || products[0] || null;
  },

  async upsertProduct(productData) {
    const products = await this.ensureProductsCatalog();
    const normalizedInput = this.normalizeProduct(productData, Date.now());
    const index = products.findIndex(product => String(product.id) === String(normalizedInput.id));

    if (index > -1) {
      products[index] = this.normalizeProduct({
        ...products[index],
        ...normalizedInput,
      }, normalizedInput.id);
    } else {
      const nextId = products.reduce((maxId, product) => Math.max(maxId, Number(product.id) || 0), 0) + 1;
      products.unshift(this.normalizeProduct({
        ...normalizedInput,
        id: nextId,
      }, nextId));
    }

    this.saveStoredProducts(products);
    return products;
  },

  // ---- Auth API ----

  /**
   * Login user
   * POST /api/auth/login
   */
  async login(credentials) {
    return this.request('/api/auth/login', {
      method: 'POST',
      body: credentials,
    });
  },

  /**
   * Register new user
   * POST /api/auth/signup
   */
  async signup(userData) {
    return this.request('/api/auth/signup', {
      method: 'POST',
      body: userData,
    });
  },

  // ---- Mock Data (fallback when API is unavailable) ----

  getMockData(endpoint, method) {
    // Product list
    if (endpoint.startsWith('/api/products') && !endpoint.match(/\/api\/products\/\d+/)) {
      return { products: MockData.products, total: MockData.products.length };
    }

    // Single product
    const productMatch = endpoint.match(/\/api\/products\/(\d+)/);
    if (productMatch) {
      const id = parseInt(productMatch[1]);
      const product = MockData.products.find(p => p.id === id);
      return product || MockData.products[0];
    }

    // Auth login/signup
    if (endpoint.includes('/api/auth/login') || endpoint.includes('/api/auth/signup')) {
      return {
        token: 'mock_jwt_token_' + Date.now(),
        user: {
          id: 1,
          name: 'Demo User',
          email: 'demo@wholesalehub.com',
          role: 'retailer',
        },
      };
    }

    return {};
  },
};

/**
 * Custom API Error class
 */
class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

/**
 * Mock product data for demo/fallback
 */
const MockData = {
  products: [
    {
      id: 1,
      name: 'Premium Wireless Bluetooth Headphones',
      category: 'Electronics',
      gender: 'Men',
      price: 79.99,
      originalPrice: 129.99,
      discount: 38,
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
      rating: 4.5,
      reviewCount: 2340,
      description: 'Experience immersive sound with our premium wireless headphones featuring active noise cancellation, 30-hour battery life, and memory foam ear cushions for all-day comfort.',
      features: [
        'Active Noise Cancellation (ANC)',
        '30-hour battery life',
        'Bluetooth 5.3 connectivity',
        'Memory foam ear cushions',
        'Built-in microphone for calls',
        'Foldable design for portability',
      ],
      bulkPricing: [
        { minQty: 10, maxQty: 49, price: 69.99 },
        { minQty: 50, maxQty: 99, price: 59.99 },
        { minQty: 100, maxQty: null, price: 49.99 },
      ],
      inStock: true,
      minOrder: 1,
    },
    {
      id: 2,
      name: 'Smart Fitness Watch Pro with Health Monitor',
      category: 'Electronics',
      gender: 'Men',
      price: 199.99,
      originalPrice: 299.99,
      discount: 33,
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
      rating: 4.7,
      reviewCount: 1856,
      description: 'Track your fitness journey with our advanced smartwatch featuring heart rate monitoring, GPS tracking, sleep analysis, and 50+ workout modes.',
      features: [
        'Heart rate & SpO2 monitoring',
        'Built-in GPS tracking',
        'Sleep quality analysis',
        '50+ workout modes',
        '7-day battery life',
        'Water resistant to 50m',
      ],
      bulkPricing: [
        { minQty: 5, maxQty: 24, price: 179.99 },
        { minQty: 25, maxQty: 49, price: 159.99 },
        { minQty: 50, maxQty: null, price: 139.99 },
      ],
      inStock: true,
      minOrder: 1,
    },
    {
      id: 3,
      name: 'Organic Cotton Premium T-Shirt Collection',
      category: 'Fashion',
      gender: 'Men',
      price: 24.99,
      originalPrice: 39.99,
      discount: 37,
      image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop',
      rating: 4.3,
      reviewCount: 3421,
      description: 'Crafted from 100% organic cotton, these premium t-shirts offer exceptional comfort and style. Available in 12 colors with a modern fit.',
      features: [
        '100% organic cotton',
        'Pre-shrunk fabric',
        'Reinforced stitching',
        'Available in 12 colors',
        'Modern slim fit',
        'Eco-friendly packaging',
      ],
      bulkPricing: [
        { minQty: 25, maxQty: 99, price: 18.99 },
        { minQty: 100, maxQty: 499, price: 14.99 },
        { minQty: 500, maxQty: null, price: 11.99 },
      ],
      inStock: true,
      minOrder: 5,
    },
    {
      id: 4,
      name: 'Professional Chef Knife Set - 8 Piece',
      category: 'Home & Kitchen',
      gender: 'Women',
      price: 89.99,
      originalPrice: 149.99,
      discount: 40,
      image: 'https://images.unsplash.com/photo-1593618998160-e34014e67546?w=400&h=400&fit=crop',
      rating: 4.8,
      reviewCount: 987,
      description: 'Premium German stainless steel knife set with ergonomic handles. Includes chef knife, bread knife, santoku, utility, paring knives, and more.',
      features: [
        'German stainless steel blades',
        'Ergonomic triple-rivet handles',
        'Professional-grade sharpness',
        'Includes wooden block',
        'Dishwasher safe',
        'Lifetime warranty',
      ],
      bulkPricing: [
        { minQty: 10, maxQty: 29, price: 74.99 },
        { minQty: 30, maxQty: 99, price: 64.99 },
        { minQty: 100, maxQty: null, price: 54.99 },
      ],
      inStock: true,
      minOrder: 1,
    },
    {
      id: 5,
      name: 'Ultra Slim Laptop Backpack - Waterproof',
      category: 'Fashion',
      gender: 'Women',
      price: 49.99,
      originalPrice: 79.99,
      discount: 37,
      image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop',
      rating: 4.4,
      reviewCount: 1543,
      description: 'Designed for the modern professional, this waterproof backpack features a dedicated laptop compartment, anti-theft design, and USB charging port.',
      features: [
        'Fits up to 15.6" laptops',
        'Waterproof exterior',
        'USB charging port',
        'Anti-theft hidden zippers',
        'Padded shoulder straps',
        'Multiple compartments',
      ],
      bulkPricing: [
        { minQty: 20, maxQty: 49, price: 39.99 },
        { minQty: 50, maxQty: 199, price: 34.99 },
        { minQty: 200, maxQty: null, price: 29.99 },
      ],
      inStock: true,
      minOrder: 1,
    },
    {
      id: 6,
      name: 'Portable Bluetooth Speaker - 360° Sound',
      category: 'Electronics',
      gender: 'Men',
      price: 59.99,
      originalPrice: 99.99,
      discount: 40,
      image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop',
      rating: 4.6,
      reviewCount: 2087,
      description: '360-degree immersive sound in a compact, waterproof design. Perfect for outdoor adventures with 24-hour battery life and deep bass.',
      features: [
        '360° surround sound',
        'IPX7 waterproof rating',
        '24-hour battery life',
        'Deep bass technology',
        'Pair two for stereo',
        'Built-in microphone',
      ],
      bulkPricing: [
        { minQty: 15, maxQty: 49, price: 49.99 },
        { minQty: 50, maxQty: 99, price: 42.99 },
        { minQty: 100, maxQty: null, price: 36.99 },
      ],
      inStock: true,
      minOrder: 1,
    },
    {
      id: 7,
      name: 'Natural Bamboo Desk Organizer Set',
      category: 'Home & Kitchen',
      gender: 'Women',
      price: 34.99,
      originalPrice: 54.99,
      discount: 36,
      image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=400&h=400&fit=crop',
      rating: 4.2,
      reviewCount: 764,
      description: 'Keep your workspace tidy with this eco-friendly bamboo desk organizer. Includes pen holder, file sorter, phone stand, and drawer.',
      features: [
        '100% natural bamboo',
        'Multi-compartment design',
        'Phone/tablet stand',
        'Built-in drawer',
        'Eco-friendly & sustainable',
        'Easy assembly',
      ],
      bulkPricing: [
        { minQty: 20, maxQty: 79, price: 27.99 },
        { minQty: 80, maxQty: 199, price: 22.99 },
        { minQty: 200, maxQty: null, price: 18.99 },
      ],
      inStock: true,
      minOrder: 1,
    },
    {
      id: 8,
      name: 'Running Shoes - Ultra Lightweight Mesh',
      category: 'Fashion',
      gender: 'Men',
      price: 69.99,
      originalPrice: 119.99,
      discount: 42,
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop',
      rating: 4.5,
      reviewCount: 4521,
      description: 'Engineered for performance with ultra-lightweight mesh upper, responsive cushioning, and superior grip. Available in 8 vibrant colors.',
      features: [
        'Ultra-lightweight mesh upper',
        'Responsive foam cushioning',
        'Rubber outsole for grip',
        'Breathable design',
        'Available in 8 colors',
        'True-to-size fit',
      ],
      bulkPricing: [
        { minQty: 12, maxQty: 47, price: 54.99 },
        { minQty: 48, maxQty: 119, price: 44.99 },
        { minQty: 120, maxQty: null, price: 37.99 },
      ],
      inStock: true,
      minOrder: 1,
    },
    {
      id: 9,
      name: 'Stainless Steel Water Bottle - Insulated',
      category: 'Sports & Outdoors',
      gender: 'Men',
      price: 29.99,
      originalPrice: 44.99,
      discount: 33,
      image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400&h=400&fit=crop',
      rating: 4.6,
      reviewCount: 3876,
      description: 'Premium double-wall vacuum insulated water bottle. Keeps drinks cold for 24 hours or hot for 12 hours. BPA-free with leak-proof lid.',
      features: [
        'Double-wall vacuum insulation',
        'Cold 24 hrs / Hot 12 hrs',
        '18/8 stainless steel',
        'BPA-free materials',
        'Leak-proof lid',
        'Available in 6 sizes',
      ],
      bulkPricing: [
        { minQty: 25, maxQty: 99, price: 22.99 },
        { minQty: 100, maxQty: 499, price: 17.99 },
        { minQty: 500, maxQty: null, price: 13.99 },
      ],
      inStock: true,
      minOrder: 1,
    },
    {
      id: 10,
      name: 'LED Desk Lamp with Wireless Charger',
      category: 'Electronics',
      gender: 'Women',
      price: 44.99,
      originalPrice: 69.99,
      discount: 36,
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop',
      rating: 4.4,
      reviewCount: 1234,
      description: 'Modern LED desk lamp with integrated Qi wireless charger, 5 brightness levels, 3 color temperatures, and touch controls.',
      features: [
        'Qi wireless charging pad',
        '5 brightness levels',
        '3 color temperature modes',
        'Touch-sensitive controls',
        'USB-C port for charging',
        'Adjustable arm & head',
      ],
      bulkPricing: [
        { minQty: 10, maxQty: 39, price: 37.99 },
        { minQty: 40, maxQty: 99, price: 32.99 },
        { minQty: 100, maxQty: null, price: 27.99 },
      ],
      inStock: true,
      minOrder: 1,
    },
    {
      id: 11,
      name: 'Yoga Mat - Extra Thick Non-Slip',
      category: 'Sports & Outdoors',
      gender: 'Women',
      price: 39.99,
      originalPrice: 59.99,
      discount: 33,
      image: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400&h=400&fit=crop',
      rating: 4.7,
      reviewCount: 2156,
      description: 'Professional-grade yoga mat with extra 6mm thickness, non-slip surface on both sides, and alignment markers. Includes carry strap.',
      features: [
        '6mm extra thick cushioning',
        'Dual non-slip surfaces',
        'Alignment guide markers',
        'TPE eco-friendly material',
        'Includes carry strap',
        'Easy to clean',
      ],
      bulkPricing: [
        { minQty: 15, maxQty: 49, price: 32.99 },
        { minQty: 50, maxQty: 149, price: 26.99 },
        { minQty: 150, maxQty: null, price: 21.99 },
      ],
      inStock: true,
      minOrder: 1,
    },
    {
      id: 12,
      name: 'Ceramic Coffee Mug Set - Handcrafted',
      category: 'Home & Kitchen',
      gender: 'Women',
      price: 19.99,
      originalPrice: 34.99,
      discount: 43,
      image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400&h=400&fit=crop',
      rating: 4.3,
      reviewCount: 1567,
      description: 'Set of 4 handcrafted ceramic coffee mugs with unique glazed finish. Microwave and dishwasher safe. 12oz capacity each.',
      features: [
        'Set of 4 mugs',
        'Handcrafted ceramic',
        'Unique glazed finish',
        'Microwave safe',
        'Dishwasher safe',
        '12oz capacity',
      ],
      bulkPricing: [
        { minQty: 20, maxQty: 79, price: 14.99 },
        { minQty: 80, maxQty: 299, price: 11.99 },
        { minQty: 300, maxQty: null, price: 8.99 },
      ],
      inStock: true,
      minOrder: 4,
    },
  ],
};

// Export for use in other modules
window.ApiService = ApiService;
window.MockData = MockData;
