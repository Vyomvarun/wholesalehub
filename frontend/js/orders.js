/**
 * Orders Module
 * Single source of truth for all orders, stored in localStorage.
 * Admin sets status; users read their own orders.
 */

const Orders = {
  KEY: 'wholesalehub_orders',

  getAll() {
    try { return JSON.parse(localStorage.getItem(this.KEY) || '[]'); }
    catch { return []; }
  },

  save(orders) {
    localStorage.setItem(this.KEY, JSON.stringify(orders));
  },

  /** Create a new order from cart items */
  create(userId, userName, userEmail, items, total, address, paymentMethod = 'wallet') {
    const orders = this.getAll();
    const order = {
      id: 'ORD-' + Date.now(),
      userId,
      userName,
      userEmail,
      items: items.map(i => ({
        name: i.name,
        quantity: i.quantity,
        price: i.price,
        originalPrice: i.originalPrice || i.price,
        image: i.image
      })),
      total,
      address,
      paymentMethod,
      status: paymentMethod === 'cod' ? 'pending_payment' : 'processing',
      createdAt: new Date().toISOString(),
    };
    orders.unshift(order);
    this.save(orders);
    return order;
  },

  /** Get orders for a specific user */
  forUser(userId) {
    return this.getAll().filter(o => o.userId === userId);
  },

  /** Admin: update order status */
  updateStatus(orderId, status) {
    const orders = this.getAll();
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx === -1) return false;
    orders[idx].status = status;
    this.save(orders);
    return true;
  },

  /** Stats for a user */
  statsForUser(userId) {
    const userOrders = this.forUser(userId);
    const totalSpent = userOrders.reduce((s, o) => s + o.total, 0);
    const savings = userOrders.reduce((s, o) => {
      return s + o.items.reduce((is, i) => is + ((i.originalPrice || i.price) - i.price) * i.quantity, 0);
    }, 0);
    return { count: userOrders.length, totalSpent, savings };
  },
};

window.Orders = Orders;