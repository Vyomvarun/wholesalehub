/**
 * Orders Page Module
 * Displays detailed order history with filtering and tracking
 */

const OrdersPage = {
  currentFilter: 'all',
  currentSort: 'newest',

  init() {
    const user = Auth.getUser();
    if (!user) {
      this.renderNotLoggedIn();
      return;
    }

    if (user.role === 'admin') {
      this.renderAdminMessage();
      return;
    }

    this.render(user);
  },

  render(user) {
    const el = document.getElementById('ordersContent');
    if (!el) return;

    const orders = Orders.forUser(user.id);
    const filteredOrders = this.getFilteredOrders(orders);

    const stats = Orders.statsForUser(user.id);

    el.innerHTML = `
      <!-- Stats Section -->
      <div class="orders-stats">
        <div class="stat-card">
          <div class="stat-icon">📦</div>
          <div class="stat-value">${stats.count}</div>
          <div class="stat-label">Total Orders</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">💵</div>
          <div class="stat-value">₹${stats.totalSpent.toFixed(2)}</div>
          <div class="stat-label">Total Spent</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">🎁</div>
          <div class="stat-value">₹${stats.savings.toFixed(2)}</div>
          <div class="stat-label">Saved</div>
        </div>
      </div>

      <!-- Filters & Sorting -->
      <div class="orders-controls">
        <div class="filter-group">
          <label>Filter by Status:</label>
          <div class="filter-buttons">
            <button class="filter-btn ${this.currentFilter === 'all' ? 'active' : ''}" onclick="OrdersPage.setFilter('all')">All</button>
            <button class="filter-btn ${this.currentFilter === 'processing' ? 'active' : ''}" onclick="OrdersPage.setFilter('processing')">Processing</button>
            <button class="filter-btn ${this.currentFilter === 'shipped' ? 'active' : ''}" onclick="OrdersPage.setFilter('shipped')">Shipped</button>
            <button class="filter-btn ${this.currentFilter === 'delivered' ? 'active' : ''}" onclick="OrdersPage.setFilter('delivered')">Delivered</button>
            <button class="filter-btn ${this.currentFilter === 'cancelled' ? 'active' : ''}" onclick="OrdersPage.setFilter('cancelled')">Cancelled</button>
          </div>
        </div>

        <div class="sort-group">
          <label>Sort by:</label>
          <select id="sortSelect" onchange="OrdersPage.setSort(this.value)">
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="highest">Highest Amount</option>
            <option value="lowest">Lowest Amount</option>
          </select>
        </div>
      </div>

      <!-- Orders List -->
      <div class="orders-list">
        ${filteredOrders.length ? `
          ${filteredOrders.map(order => this.renderOrderCard(order)).join('')}
        ` : `
          <div class="empty-state">
            <div class="empty-icon">📭</div>
            <h3>No orders yet</h3>
            <p>Start shopping to build your order history!</p>
            <a href="${getPagePath('products')}" class="btn btn-primary">🛍️ Continue Shopping</a>
          </div>
        `}
      </div>
    `;
  },

  renderOrderCard(order) {
    const createdDate = new Date(order.createdAt);
    const formattedDate = createdDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    const formattedTime = createdDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const statusIcons = {
      'processing': '⏳',
      'shipped': '📦',
      'delivered': '✅',
      'cancelled': '❌'
    };

    const statusIcon = statusIcons[order.status] || '📦';

    return `
      <div class="order-card" onclick="OrdersPage.toggleDetails('${order.id}')">
        <div class="order-card-header">
          <div class="order-info">
            <div class="order-id">${order.id}</div>
            <div class="order-date">${formattedDate} at ${formattedTime}</div>
          </div>
          <div class="order-summary">
            <div class="order-total">₹${order.total.toFixed(2)}</div>
            <span class="order-status ${order.status}">${statusIcon} ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}</span>
          </div>
        </div>

        <div class="order-card-preview">
          <div class="items-preview">
            ${order.items.slice(0, 3).map(item => `
              <div class="preview-item">
                <img src="${item.image}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/60x60/1E2A4A/A0A0B8?text=P'">
              </div>
            `).join('')}
            ${order.items.length > 3 ? `
              <div class="preview-item more">+${order.items.length - 3}</div>
            ` : ''}
          </div>
          <div class="items-text">
            <span>${order.items.length} item${order.items.length > 1 ? 's' : ''}</span>
          </div>
        </div>

        <div class="order-card-details" id="details-${order.id}" style="display:none;">
          <div class="details-content">
            <h4>Items</h4>
            <div class="order-items-list">
              ${order.items.map(item => `
                <div class="order-item">
                  <div class="oi-image">
                    <img src="${item.image}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/80x80/1E2A4A/A0A0B8?text=P'">
                  </div>
                  <div class="oi-details">
                    <div class="oi-name">${item.name}</div>
                    <div class="oi-qty">Qty: ${item.quantity}</div>
                  </div>
                  <div class="oi-price">
                    <div class="price">₹${(item.price * item.quantity).toFixed(2)}</div>
                    ${item.originalPrice && item.originalPrice > item.price ? `
                      <div class="orig-price">₹${(item.originalPrice * item.quantity).toFixed(2)}</div>
                    ` : ''}
                  </div>
                </div>
              `).join('')}
            </div>

            <div class="order-totals">
              <div class="total-line">
                <span>Subtotal</span>
                <span>₹${order.items.reduce((sum, i) => sum + (i.price * i.quantity), 0).toFixed(2)}</span>
              </div>
              <div class="total-line">
                <span>Shipping</span>
                <span>${order.total - order.items.reduce((sum, i) => sum + (i.price * i.quantity), 0) - (order.total * 0.08 / 1.08) < 0 ? 'FREE' : '₹' + (order.total - order.items.reduce((sum, i) => sum + (i.price * i.quantity), 0) - (order.total * 0.08 / 1.08)).toFixed(2)}</span>
              </div>
              <div class="total-line">
                <span>Tax (8%)</span>
                <span>₹${(order.total * 0.08 / 1.08).toFixed(2)}</span>
              </div>
              <div class="total-line grand-total">
                <span>Total Amount Paid</span>
                <span>₹${order.total.toFixed(2)}</span>
              </div>
            </div>

            <h4 style="margin-top:20px;">Delivery Address</h4>
            <div class="address-box">
              <div class="address-line"><strong>${order.address.name}</strong></div>
              ${order.address.phone ? `<div class="address-line">📞 ${order.address.phone}</div>` : ''}
              <div class="address-line">${order.address.street}</div>
              <div class="address-line">${order.address.city}${order.address.zip ? ', ' + order.address.zip : ''}</div>
            </div>

            <h4 style="margin-top:20px;">Payment Information</h4>
            <div class="payment-info-box">
              <div class="payment-method ${order.paymentMethod || 'wallet'}">
                <span class="payment-method-icon">${order.paymentMethod === 'cod' ? '🚚' : '💳'}</span>
                <div class="payment-method-details">
                  <div class="payment-method-title">${order.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'Wallet Payment'}</div>
                  <div class="payment-method-desc">
                    ${order.paymentMethod === 'cod' ? 'Payment to be collected at delivery' : 'Paid from wallet balance'}
                  </div>
                </div>
              </div>
            </div>

            <h4 style="margin-top:20px;">Order Status</h4>
            <div class="status-timeline">
              <div class="timeline-item ${order.status === 'processing' || order.status === 'shipped' || order.status === 'delivered' || order.status === 'pending_payment' ? 'completed' : ''}">
                <div class="timeline-dot">📋</div>
                <div class="timeline-label">Order Placed</div>
                <div class="timeline-date">${formattedDate}</div>
              </div>
              <div class="timeline-item ${order.status === 'pending_payment' ? 'active' : order.status === 'shipped' || order.status === 'delivered' ? 'completed' : ''}">
                <div class="timeline-dot">${order.status === 'pending_payment' ? '💳' : '📦'}</div>
                <div class="timeline-label">${order.status === 'pending_payment' ? 'Awaiting Payment' : 'Processing'}</div>
              </div>
              <div class="timeline-item ${order.status === 'shipped' || order.status === 'delivered' ? 'completed' : ''}">
                <div class="timeline-dot">🚚</div>
                <div class="timeline-label">Shipped</div>
              </div>
              <div class="timeline-item ${order.status === 'delivered' ? 'completed' : ''}">
                <div class="timeline-dot">✅</div>
                <div class="timeline-label">Delivered</div>
              </div>
            </div>

            <div class="details-actions">
              <button class="btn btn-outline" onclick="OrdersPage.downloadInvoice('${order.id}')">📥 Download Invoice</button>
              <button class="btn btn-outline" onclick="OrdersPage.reorderItems('${order.id}')">🔄 Reorder Items</button>
              ${order.status === 'delivered' ? `
                <button class="btn btn-outline" onclick="window.location.href='${getPagePath('product-detail')}?id=review&order=${order.id}'">⭐ Leave Review</button>
              ` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  toggleDetails(orderId) {
    const detailsEl = document.getElementById('details-' + orderId);
    if (detailsEl) {
      const isVisible = detailsEl.style.display !== 'none';
      document.querySelectorAll('.order-card-details').forEach(el => el.style.display = 'none');
      detailsEl.style.display = isVisible ? 'none' : 'block';
    }
  },

  getFilteredOrders(orders) {
    let filtered = orders;

    // Apply filter
    if (this.currentFilter !== 'all') {
      filtered = filtered.filter(o => o.status === this.currentFilter);
    }

    // Apply sort
    if (this.currentSort === 'newest') {
      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (this.currentSort === 'oldest') {
      filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (this.currentSort === 'highest') {
      filtered.sort((a, b) => b.total - a.total);
    } else if (this.currentSort === 'lowest') {
      filtered.sort((a, b) => a.total - b.total);
    }

    return filtered;
  },

  setFilter(filter) {
    this.currentFilter = filter;
    const user = Auth.getUser();
    if (user) this.render(user);
  },

  setSort(sort) {
    this.currentSort = sort;
    const user = Auth.getUser();
    if (user) this.render(user);
  },

  downloadInvoice(orderId) {
    const orders = Orders.getAll();
    const order = orders.find(o => o.id === orderId);
    if (!order) {
      Toast.show('Order not found', 'error');
      return;
    }

    // Create a simple text invoice
    const invoiceContent = `
================================
          INVOICE
================================
Order ID: ${order.id}
Date: ${new Date(order.createdAt).toLocaleDateString()}
================================

CUSTOMER DETAILS:
Name: ${order.address.name}
Email: ${order.userEmail}
Phone: ${order.address.phone || 'N/A'}
Address: ${order.address.street}, ${order.address.city} ${order.address.zip}

================================
ORDER ITEMS:
================================
${order.items.map(item => `${item.name}
  Qty: ${item.quantity} × ₹${item.price.toFixed(2)} = ₹${(item.quantity * item.price).toFixed(2)}`).join('\n')}

================================
SUMMARY:
================================
Subtotal: ₹${order.items.reduce((sum, i) => sum + (i.quantity * i.price), 0).toFixed(2)}
Shipping: ${order.total - order.items.reduce((sum, i) => sum + (i.quantity * i.price), 0) - (order.total * 0.08 / 1.08) < 1 ? 'FREE' : '₹' + (order.total - order.items.reduce((sum, i) => sum + (i.quantity * i.price), 0) - (order.total * 0.08 / 1.08)).toFixed(2)}
Tax (8%): ₹${(order.total * 0.08 / 1.08).toFixed(2)}
TOTAL: ₹${order.total.toFixed(2)}
Status: ${order.status}
================================
Thank you for shopping with WholesaleHub!
    `;

    const blob = new Blob([invoiceContent], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${order.id}.txt`;
    a.click();
    window.URL.revokeObjectURL(url);
    Toast.show('Invoice downloaded!', 'success');
  },

  reorderItems(orderId) {
    const orders = Orders.getAll();
    const order = orders.find(o => o.id === orderId);
    if (!order) {
      Toast.show('Order not found', 'error');
      return;
    }

    // Add items to cart
    order.items.forEach(item => {
      // Fetch full product details and add to cart
      const existingItem = Cart.getItems().find(ci => ci.name === item.name);
      if (existingItem) {
        Cart.updateQuantity(item.name, existingItem.quantity + item.quantity);
      } else {
        // Create cart item from order item
        Cart.addItem({
          id: item.name.toLowerCase().replace(/\s+/g, '-'),
          name: item.name,
          price: item.price,
          image: item.image,
          quantity: item.quantity,
          category: 'Previous Order'
        });
      }
    });

    Toast.show(`${order.items.length} item${order.items.length > 1 ? 's' : ''} added to cart!`, 'success');
    setTimeout(() => {
      window.location.href = getPagePath('cart');
    }, 1000);
  },

  renderNotLoggedIn() {
    const el = document.getElementById('ordersContent');
    if (el) {
      el.innerHTML = `
        <div style="text-align:center;padding:80px 20px;">
          <div style="font-size:4rem;margin-bottom:24px;">🔐</div>
          <h2 style="font-family:var(--font-display);font-size:1.8rem;margin-bottom:12px;">Login Required</h2>
          <p style="color:var(--text-secondary);max-width:400px;margin:0 auto 32px;line-height:1.6;">
            Please log in to view your order history.
          </p>
          <a href="${getPagePath('login')}" class="btn btn-primary btn-lg">🔑 Login Now</a>
        </div>`;
    }
  },

  renderAdminMessage() {
    const el = document.getElementById('ordersContent');
    if (el) {
      el.innerHTML = `
        <div style="text-align:center;padding:80px 20px;">
          <div style="font-size:3rem;margin-bottom:24px;">👨‍💼</div>
          <h2 style="font-family:var(--font-display);font-size:1.8rem;margin-bottom:12px;">Admin Access</h2>
          <p style="color:var(--text-secondary);max-width:400px;margin:0 auto 32px;line-height:1.6;">
            Admin accounts manage the store but don't have personal orders. Visit the admin panel to manage customer orders.
          </p>
          <a href="${getPagePath('admin')}" class="btn btn-primary btn-lg">📊 Go to Admin Panel</a>
        </div>`;
    }
  }
};

window.OrdersPage = OrdersPage;
