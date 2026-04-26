/**
 * Cart Module
 * Handles all shopping cart operations using localStorage.
 */

const Cart = {
  STORAGE_KEY: 'wholesalehub_cart',

  /**
   * Get all cart items from localStorage
   * @returns {Array} Cart items
   */
  getItems() {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  /**
   * Save cart items to localStorage
   * @param {Array} items - Cart items array
   */
  saveItems(items) {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
    this.updateCartBadge();
    document.dispatchEvent(new CustomEvent('cartUpdated', { detail: { items } }));
  },

  /**
   * Add a product to cart
   * @param {object} product - Product object to add
   * @param {number} quantity - Quantity to add (default: 1)
   */
  addItem(product, quantity = 1) {
    if (window.Auth && Auth.isAdmin()) {
      Toast.show('Admin accounts cannot use the cart.', 'info');
      return;
    }
    const items = this.getItems();
    const existingIndex = items.findIndex(item => item.id === product.id);

    if (existingIndex > -1) {
      items[existingIndex].quantity += quantity;
    } else {
      items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice,
        image: product.image,
        category: product.category,
        quantity: quantity,
      });
    }

    this.saveItems(items);
    Toast.show(`${product.name} added to cart!`, 'success');
  },

  /**
   * Remove an item from cart
   * @param {number} productId - Product ID to remove
   */
  removeItem(productId) {
    let items = this.getItems();
    const removed = items.find(item => item.id === productId);
    items = items.filter(item => item.id !== productId);
    this.saveItems(items);
    if (removed) {
      Toast.show(`${removed.name} removed from cart`, 'info');
    }
  },

  /**
   * Update item quantity
   * @param {number} productId - Product ID
   * @param {number} newQuantity - New quantity value
   */
  updateQuantity(productId, newQuantity) {
    const items = this.getItems();
    const index = items.findIndex(item => item.id === productId);

    if (index > -1) {
      if (newQuantity <= 0) {
        this.removeItem(productId);
        return;
      }
      items[index].quantity = newQuantity;
      this.saveItems(items);
    }
  },

  /**
   * Get total number of items in cart
   * @returns {number} Total item count
   */
  getItemCount() {
    const items = this.getItems();
    return items.reduce((sum, item) => sum + item.quantity, 0);
  },

  /**
   * Get cart subtotal
   * @returns {number} Subtotal amount
   */
  getSubtotal() {
    const items = this.getItems();
    return items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  },

  /**
   * Get total savings (discount)
   * @returns {number} Total savings
   */
  getSavings() {
    const items = this.getItems();
    return items.reduce((sum, item) => {
      const saving = (item.originalPrice - item.price) * item.quantity;
      return sum + saving;
    }, 0);
  },

  /**
   * Clear all items from cart
   */
  clearCart() {
    localStorage.removeItem(this.STORAGE_KEY);
    this.updateCartBadge();
    document.dispatchEvent(new CustomEvent('cartUpdated', { detail: { items: [] } }));
  },

  /**
   * Update cart badge count in navbar
   */
  updateCartBadge() {
    const badges = document.querySelectorAll('.cart-count');
    if (window.Auth && Auth.isAdmin()) {
      badges.forEach(badge => {
        badge.textContent = 0;
        badge.style.display = 'none';
      });
      return;
    }
    const count = this.getItemCount();
    badges.forEach(badge => {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    });
  },
};

// Initialize cart badge on page load
document.addEventListener('DOMContentLoaded', () => {
  Cart.updateCartBadge();
});

window.Cart = Cart;
