/**
 * Dashboard Module — real data from localStorage
 */

const Dashboard = {
  init() {
    const user = Auth.getUser();
    if (!user) return;
    if (user.role === 'admin') {
      // Only redirect if not already on admin page
      if (!window.location.pathname.includes('admin.html')) {
        window.location.href = getPagePath('admin');
      }
      return;
    }
    this.render(user);
  },

  render(user) {
    const el = document.getElementById('dashboardContent');
    if (!el) return;

    const isW = user.role === 'wholesaler';
    const stats = Orders.statsForUser(user.id);
    const orders = Orders.forUser(user.id);

    el.innerHTML = `
      <!-- Header -->
      <div class="dashboard-header">
        <div>
          <h1>Welcome back, ${user.name}! 👋</h1>
          <p style="color:var(--text-secondary);margin-top:4px;">
            <span class="badge ${isW ? 'badge-primary' : 'badge-success'}">${user.role}</span>
            &nbsp;Here's your overview
          </p>
        </div>
        <div class="user-info">
          <div>
            <div style="font-weight:600;">${user.name}</div>
            <div style="color:var(--text-muted);font-size:0.85rem;">${user.email}</div>
          </div>
          <div class="user-avatar">${user.name.charAt(0).toUpperCase()}</div>
        </div>
      </div>

      <!-- Stats -->
      <div class="dashboard-stats">
        <div class="stat-card">
          <div class="stat-icon">🛒</div>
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
          <div class="stat-label">Total Savings</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">💳</div>
          <div class="stat-value live-credit-display">₹${(user.credits||0).toFixed(2)}</div>
          <div class="stat-label">Wallet Balance</div>
        </div>
      </div>

      <!-- Grid -->
      <div class="dashboard-grid">
        <!-- Orders -->
        <div class="dashboard-card" style="grid-column:1/-1;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <h3>📦 Order History</h3>
            ${orders.length ? `<a href="${getPagePath('orders')}" class="btn btn-sm btn-outline">View All →</a>` : ''}
          </div>
          ${orders.length ? `
            <div>${orders.slice(0, 3).map(o => `
              <div class="order-history-item">
                <div class="ohi-left">
                  <div class="ohi-id">${o.id}</div>
                  <div class="ohi-date">${new Date(o.createdAt).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'})}</div>
                  <div class="ohi-items">${o.items.map(i=>i.name).join(', ').substring(0,60)}${o.items.length>1?'…':''}</div>
                </div>
                <div class="ohi-right">
                  <div class="ohi-total">₹${o.total.toFixed(2)}</div>
                  <span class="order-status ${o.status}">${o.status}</span>
                </div>
              </div>`).join('')}</div>` :
            `<div style="color:var(--text-muted);font-size:0.9rem;padding:20px 0;">No orders yet. <a href="${getPagePath('products')}" style="color:var(--primary-light);">Start shopping →</a></div>`
          }
        </div>

        <!-- Wallet / Credits -->
        <div class="dashboard-card">
          <h3>💳 Wallet</h3>
          <div style="text-align:center;padding:12px 0;">
            <div class="credit-big live-credit-display">₹${(user.credits||0).toFixed(2)}</div>
            <div style="color:var(--text-muted);font-size:0.85rem;margin:8px 0 20px;">Available Credits</div>
          </div>
          <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:12px;">Add funds to your wallet to place orders:</p>
          <div class="credit-add-btns">
            ${[10,25,50,100,200,500].map(a=>`<button onclick="dashAddCredits(${a})">+₹${a}</button>`).join('')}
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="dashboard-card">
          <h3>⚡ Quick Actions</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
            <a href="${getPagePath('products')}" class="btn btn-primary" style="text-align:center;">🛍️ Shop Now</a>
            <a href="${getPagePath('cart')}" class="btn btn-outline" style="text-align:center;">🛒 View Cart</a>
          </div>
          ${!isW ? `
          <div style="padding:16px;background:rgba(108,92,231,0.1);border:1px solid rgba(108,92,231,0.2);border-radius:10px;margin-top:8px;">
            <div style="font-weight:600;margin-bottom:6px;">🎯 Upgrade to Wholesale</div>
            <div style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:12px;">Get up to 60% off bulk orders.</div>
            <button class="btn btn-primary btn-sm" onclick="Toast.show('Application submitted!','success')">Apply Now</button>
          </div>` : ''}
        </div>
      </div>`;
  }
};

function dashAddCredits(amt) {
  Auth.addCredits(amt);
  // Refresh all credit displays on page
  const user = Auth.getUser();
  document.querySelectorAll('.live-credit-display').forEach(el => {
    el.textContent = '₹' + (user.credits||0).toFixed(2);
  });
}

window.Dashboard = Dashboard;

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('dashboardContent')) {
    const user = Auth.getUser();
    if (user) Dashboard.init();
    else {
      document.getElementById('dashboardContent').innerHTML = `
        <div style="text-align:center;padding:80px 20px;">
          <div style="font-size:4rem;margin-bottom:24px;">🔐</div>
          <h2 style="font-family:var(--font-display);font-size:1.8rem;margin-bottom:12px;">Login Required</h2>
          <p style="color:var(--text-secondary);max-width:400px;margin:0 auto 32px;line-height:1.6;">
            Please log in to access your personalized dashboard.
          </p>
          <a href="${getPagePath('login')}" class="btn btn-primary btn-lg">🔑 Login Now</a>
        </div>`;
    }
  }
});