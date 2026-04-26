/**
 * Auth Module — login, signup, session, credits, navbar UI
 */

const ADMIN_EMAIL = 'admin@wholesalehub.com';
const ADMIN_PASSWORD = 'admin123';

const Auth = {
  TOKEN_KEY: 'wholesalehub_token',
  USER_KEY:  'wholesalehub_user',
  USERS_DB:  'wholesalehub_users_db',

  /* ---- DB helpers ---- */
  getUsersDB() {
    try { return JSON.parse(localStorage.getItem(this.USERS_DB) || '[]'); }
    catch { return []; }
  },
  saveUsersDB(users) { localStorage.setItem(this.USERS_DB, JSON.stringify(users)); },

  getUser() {
    try { return JSON.parse(localStorage.getItem(this.USER_KEY)); }
    catch { return null; }
  },
  isAuthenticated() { return !!localStorage.getItem(this.TOKEN_KEY); },
  isAdmin() { const u = this.getUser(); return u && u.role === 'admin'; },

  /* Refresh from DB so credits/data stay fresh */
  refreshUser() {
    const cur = this.getUser();
    if (!cur || cur.role === 'admin') return;
    const db = this.getUsersDB();
    const fresh = db.find(u => u.id === cur.id);
    if (fresh) localStorage.setItem(this.USER_KEY, JSON.stringify(fresh));
  },

  /* ---- Auth actions ---- */
  login(email, password) {
    if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      const admin = { id: 'admin', name: 'Admin', email: ADMIN_EMAIL, role: 'admin', credits: 0 };
      localStorage.setItem(this.TOKEN_KEY, 'admin_token');
      localStorage.setItem(this.USER_KEY, JSON.stringify(admin));
      this.updateUI();
      Toast.show('Welcome, Admin!', 'success');
      setTimeout(() => { window.location.href = getPagePath('admin'); }, 700);
      return;
    }
    const db = this.getUsersDB();
    const user = db.find(u => u.email === email && u.password === password);
    if (!user) { Toast.show('Invalid email or password.', 'error'); return; }
    localStorage.setItem(this.TOKEN_KEY, 'token_' + user.id);
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.updateUI();
    Toast.show('Welcome back, ' + user.name + '!', 'success');
    setTimeout(() => { window.location.href = getPagePath('dashboard'); }, 700);
  },

  signup(data) {
    const db = this.getUsersDB();
    if (db.find(u => u.email === data.email)) {
      Toast.show('Email already registered.', 'error');
      return false;
    }
    const newUser = {
      id: 'u_' + Date.now(),
      name: data.name, email: data.email, password: data.password,
      role: data.role || 'retailer',
      credits: 0,
      joinedAt: new Date().toISOString(),
    };
    db.push(newUser);
    this.saveUsersDB(db);
    localStorage.setItem(this.TOKEN_KEY, 'token_' + newUser.id);
    localStorage.setItem(this.USER_KEY, JSON.stringify(newUser));
    this.updateUI();
    Toast.show('Account created! Welcome, ' + newUser.name + '!', 'success');
    setTimeout(() => { window.location.href = getPagePath('dashboard'); }, 700);
    return true;
  },

  logout() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    if (window.Cart) Cart.clearCart();
    this.updateUI();
    Toast.show('Logged out.', 'info');
    const isInPages = window.location.pathname.includes('/pages/');
    setTimeout(() => { window.location.href = isInPages ? '../index.html' : 'index.html'; }, 600);
  },

  /* ---- Credit helpers ---- */
  updateUserData(updates) {
    const cur = this.getUser();
    if (!cur || cur.role === 'admin') return;
    const db = this.getUsersDB();
    const idx = db.findIndex(u => u.id === cur.id);
    if (idx === -1) return;
    Object.assign(db[idx], updates);
    this.saveUsersDB(db);
    localStorage.setItem(this.USER_KEY, JSON.stringify(db[idx]));
    this.updateUI();
    return db[idx];
  },

  addCredits(amount) {
    const cur = this.getUser();
    if (!cur) return;
    amount = parseFloat(amount) || 0;
    const newVal = +((cur.credits || 0) + amount).toFixed(2);
    this.updateUserData({ credits: newVal });
    Toast.show(`₹${amount.toFixed(2)} added! Balance: ₹${newVal.toFixed(2)}`, 'success');
    return newVal;
  },

  deductCredits(amount) {
    const cur = this.getUser();
    if (!cur) return false;
    const bal = cur.credits || 0;
    if (bal < amount) return false;
    this.updateUserData({ credits: +( bal - amount).toFixed(2) });
    return true;
  },

  /* ---- Navbar & Page UI update ---- */
  updateUI() {
    const user = this.getUser();
    document.body.classList.toggle('admin-session', !!(user && user.role === 'admin'));

    /* 1. Navbar Updates */
    const loginLink = document.getElementById('nav-login-link');
    const userMenu  = document.getElementById('nav-user-menu');
    const cartLinks = document.querySelectorAll('.cart-link');

    if (user) {
      if (loginLink) loginLink.style.display = 'none';
      cartLinks.forEach(link => {
        link.style.display = user.role === 'admin' ? 'none' : 'flex';
      });
      if (userMenu) {
        userMenu.style.display = 'flex';
        const initial = user.name.charAt(0).toUpperCase();

        userMenu.innerHTML = `
          <span class="nav-user-greeting">Hi, ${user.name.split(' ')[0]}</span>
          <div style="position:relative;">
            <button class="nav-avatar-btn" id="navAvatarBtn" title="${user.name}">${initial}</button>
            <div class="nav-dropdown" id="navDropdown">
              <div class="nav-dropdown-header">
                <div class="dh-name">${user.name}</div>
                <div class="dh-email">${user.email}</div>
                ${user.role !== 'admin' ? `<div class="dh-credits">💳 ₹${(user.credits||0).toFixed(2)} credits</div>` : '<div class="dh-credits admin-badge">👑 Admin</div>'}
              </div>
              ${user.role === 'admin'
                ? `<button class="nav-dropdown-item" onclick="window.location.href=getPagePath('admin')">⚙️ Admin Panel</button>`
                : `<button class="nav-dropdown-item" onclick="window.location.href=getPagePath('dashboard')">📊 Dashboard</button>
                   <button class="nav-dropdown-item" onclick="CreditModal.open()">💳 Add Credits</button>`
              }
              <hr>
              <button class="nav-dropdown-item danger" onclick="Auth.logout()">🚪 Logout</button>
            </div>
          </div>`;

        // Toggle dropdown
        const avatarBtn = document.getElementById('navAvatarBtn');
        const dropdown = document.getElementById('navDropdown');
        if (avatarBtn && dropdown) {
          avatarBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdown.classList.toggle('open');
            // Close other dropdowns if any
          });
          document.addEventListener('click', () => { dropdown.classList.remove('open'); });
        }
      }
    } else {
      if (loginLink) loginLink.style.display = 'flex';
      cartLinks.forEach(link => {
        link.style.display = 'flex';
      });
      if (userMenu)  { userMenu.style.display = 'none'; userMenu.innerHTML = ''; }
    }

    /* 2. Page-Specific CTA Updates (Home page hero, etc.) */
    const heroCta = document.getElementById('hero-cta');
    if (heroCta) {
      if (user) {
        heroCta.textContent = `Hi, ${user.name.split(' ')[0]} 👋`;
        heroCta.href = getPagePath('dashboard');
      } else {
        heroCta.textContent = '🚀 Get Started Free';
        heroCta.href = getPagePath('login');
      }
    }

    // Update all "Create Account" buttons on home page if logged in
    if (user) {
      document.querySelectorAll('a[href*="login.html?tab=signup"], a[href*="login.html"]').forEach(btn => {
        if (btn.id === 'nav-login-link' || btn.id === 'hero-cta') return;
        btn.textContent = 'Go to Dashboard →';
        btn.href = getPagePath('dashboard');
      });
    }
  },
};

document.addEventListener('DOMContentLoaded', () => {
  Auth.refreshUser();
  Auth.updateUI();
});

window.Auth = Auth;
