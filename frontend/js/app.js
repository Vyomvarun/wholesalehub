/**
 * App.js — shared utilities, navbar/footer, toast, scroll animations
 */

/* ---- Path helper ---- */
function getPagePath(page) {
  const inPages = window.location.pathname.includes('/pages/');
  const pre  = inPages ? '' : 'pages/';
  const home = inPages ? '../' : '';
  const map = {
    home:           `${home}index.html`,
    login:          `${pre}login.html`,
    products:       `${pre}products.html`,
    'product-detail': `${pre}product-detail.html`,
    cart:           `${pre}cart.html`,
    dashboard:      `${pre}dashboard.html`,
    orders:         `${pre}orders.html`,
    admin:          `${pre}admin.html`,
  };
  return map[page] || '#';
}
window.getPagePath = getPagePath;

/* ---- Toast ---- */
const Toast = {
  container: null,
  init() {
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  },
  show(msg, type = 'info') {
    if (!this.container) this.init();
    const icons = { success:'✅', error:'❌', info:'ℹ️' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span class="toast-icon">${icons[type]||icons.info}</span>
      <span class="toast-message">${msg}</span>
      <button class="toast-close" onclick="this.parentElement.remove()">✕</button>`;
    this.container.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }
};
window.Toast = Toast;

/* ---- Debounce ---- */
function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
window.debounce = debounce;

/* ---- Navbar HTML ---- */
function getNavbarHTML() {
  return `
    <nav class="navbar" id="mainNavbar">
      <div class="container">
        <a href="${getPagePath('home')}" class="navbar-logo">
          <div class="logo-icon">🏪</div>
          <span>WholesaleHub</span>
        </a>
        <div class="navbar-search">
          <span class="search-icon">🔍</span>
          <input type="text" placeholder="Search products, categories..." id="globalSearch" aria-label="Search">
        </div>
        <button class="menu-toggle" id="menuToggle" aria-label="Toggle menu">
          <span></span><span></span><span></span>
        </button>
        <div class="navbar-actions" id="navbarActions">
          <a href="${getPagePath('products')}" class="nav-link"><span class="icon">🛍️</span> Products</a>
          <a href="${getPagePath('login')}" class="nav-link" id="nav-login-link"><span class="icon">👤</span> Login</a>
          <div class="nav-user-menu" id="nav-user-menu" style="display:none;"></div>
          <a href="${getPagePath('cart')}" class="nav-link cart-link">
            <span class="icon">🛒</span> Cart
            <span class="cart-count" style="display:none;">0</span>
          </a>
        </div>
      </div>
    </nav>`;
}
window.getNavbarHTML = getNavbarHTML;

/* ---- Footer HTML ---- */
function getFooterHTML() {
  return `
    <footer class="footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <a href="${getPagePath('home')}" class="navbar-logo">
              <div class="logo-icon">🏪</div><span>WholesaleHub</span>
            </a>
            <p>Your one-stop destination for wholesale and retail shopping. Connect with suppliers and get the best bulk pricing.</p>
            <div class="footer-social">
              <a href="#" aria-label="Facebook">📘</a>
              <a href="#" aria-label="Twitter">🐦</a>
              <a href="#" aria-label="Instagram">📷</a>
              <a href="#" aria-label="LinkedIn">💼</a>
            </div>
          </div>
          <div class="footer-column">
            <h4>Quick Links</h4>
            <ul>
              <li><a href="${getPagePath('home')}">Home</a></li>
              <li><a href="${getPagePath('products')}">All Products</a></li>
              <li><a href="${getPagePath('dashboard')}">Dashboard</a></li>
            </ul>
          </div>
          <div class="footer-column">
            <h4>Customer Service</h4>
            <ul>
              <li><a href="#">Contact Us</a></li>
              <li><a href="#">FAQ</a></li>
              <li><a href="#">Shipping Info</a></li>
              <li><a href="#">Returns & Refunds</a></li>
            </ul>
          </div>
          <div class="footer-column">
            <h4>Business</h4>
            <ul>
              <li><a href="#">Wholesale Program</a></li>
              <li><a href="#">Become a Supplier</a></li>
              <li><a href="#">Bulk Pricing</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <p>© ${new Date().getFullYear()} WholesaleHub. All rights reserved.</p>
          <div class="footer-bottom-links">
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>`;
}
window.getFooterHTML = getFooterHTML;

/* ---- Navbar behaviour ---- */
function initNavbar() {
  const navbar  = document.querySelector('.navbar');
  const toggle  = document.getElementById('menuToggle');
  const actions = document.getElementById('navbarActions');

  if (navbar) {
    window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 50));
  }

  if (toggle && actions) {
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('active');
      actions.classList.toggle('active');
    });
  }

  const searchInput = document.querySelector('#globalSearch');
  if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && e.target.value.trim()) {
        window.location.href = `${getPagePath('products')}?search=${encodeURIComponent(e.target.value.trim())}`;
      }
    });
  }
}

/* ---- Scroll animations ---- */
function initScrollAnimations() {
  const obs = new IntersectionObserver(
    entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }),
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );
  document.querySelectorAll('.fade-in, .stagger-in').forEach(el => obs.observe(el));
}

/* ---- Master init ---- */
document.addEventListener('DOMContentLoaded', () => {
  const navPH = document.getElementById('navbar-placeholder');
  if (navPH) navPH.outerHTML = getNavbarHTML();

  const footPH = document.getElementById('footer-placeholder');
  if (footPH) footPH.outerHTML = getFooterHTML();

  Toast.init();
  initNavbar();
  initScrollAnimations();

  if (window.Cart)  Cart.updateCartBadge();
  if (window.Auth)  Auth.updateUI();
});