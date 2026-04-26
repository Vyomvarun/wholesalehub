/**
 * Checkout Module
 * Credit-based checkout: validates balance, places order, clears cart.
 */

const Checkout = {
  selectedPaymentMethod: 'wallet',

  open() {
    if (!Auth.isAuthenticated()) {
      Toast.show('Please login to checkout.', 'info');
      setTimeout(() => { window.location.href = getPagePath('login'); }, 800);
      return;
    }
    this.selectedPaymentMethod = 'wallet'; // Reset to default
    this.renderModal();
    document.getElementById('checkoutModal').classList.add('active');
  },

  close() {
    const m = document.getElementById('checkoutModal');
    if (m) m.classList.remove('active');
  },

  renderModal() {
    // Remove old modal if exists
    const old = document.getElementById('checkoutModal');
    if (old) old.remove();

    const user = Auth.getUser();
    const items = Cart.getItems();
    const subtotal = Cart.getSubtotal();
    const shipping = subtotal >= 500 ? 0 : 29.99;
    const tax = +(subtotal * 0.08).toFixed(2);
    const total = +(subtotal + shipping + tax).toFixed(2);
    const credits = user.credits || 0;
    const canAffordWallet = credits >= total;

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'checkoutModal';
    overlay.innerHTML = `
      <div class="modal">
        <button class="modal-close" onclick="Checkout.close()">✕</button>
        <div class="modal-title">🛒 Checkout</div>

        <div class="checkout-section">
          <h3>Order Summary</h3>
          ${items.map(i => `
            <div class="checkout-summary-line">
              <span>${i.name} × ${i.quantity}</span>
              <span>₹${(i.price * i.quantity).toFixed(2)}</span>
            </div>`).join('')}
          <div class="checkout-summary-line">
            <span>Shipping</span>
            <span>${shipping === 0 ? 'FREE' : '₹' + shipping.toFixed(2)}</span>
          </div>
          <div class="checkout-summary-line">
            <span>Tax (8%)</span>
            <span>₹${tax.toFixed(2)}</span>
          </div>
          <div class="checkout-summary-line total-line">
            <span>Total Due</span>
            <span>₹${total.toFixed(2)}</span>
          </div>
        </div>

        <div class="checkout-section">
          <h3>💳 Payment Method</h3>
          <div class="payment-method-selector">
            <div class="payment-option">
              <input type="radio" id="payment-wallet" name="paymentMethod" value="wallet" checked onchange="Checkout.selectedPaymentMethod = 'wallet'; Checkout.updatePaymentUI();">
              <label for="payment-wallet" class="payment-label">
                <span class="payment-icon">💰</span>
                <span class="payment-title">Wallet</span>
                <span class="payment-desc">Pay using your wallet credits</span>
              </label>
            </div>
            <div class="payment-option">
              <input type="radio" id="payment-cod" name="paymentMethod" value="cod" onchange="Checkout.selectedPaymentMethod = 'cod'; Checkout.updatePaymentUI();">
              <label for="payment-cod" class="payment-label">
                <span class="payment-icon">🚚</span>
                <span class="payment-title">Cash on Delivery (COD)</span>
                <span class="payment-desc">Pay when order is delivered</span>
              </label>
            </div>
          </div>
        </div>

        <div class="checkout-section" id="walletSection">
          <h3>Your Wallet</h3>
          <div class="credit-wallet">
            <div class="cw-label">Available Credits</div>
            <div class="cw-amount">₹${credits.toFixed(2)}</div>
          </div>
          ${!canAffordWallet ? `<div class="checkout-summary-line warn">
            ⚠️ Insufficient credits. Need ₹${(total - credits).toFixed(2)} more.
            <button class="btn btn-sm btn-outline" style="margin-left:auto;" onclick="Checkout.close(); CreditModal.open();">Add Credits</button>
          </div>` : ''}
        </div>

        <div class="checkout-section">
          <h3>Delivery Address</h3>
          <div class="address-grid">
            <div class="form-group"><label>Full Name</label><input id="co-name" type="text" value="${user.name}" placeholder="Full Name"></div>
            <div class="form-group"><label>Phone</label><input id="co-phone" type="text" placeholder="Phone number"></div>
            <div class="form-group full"><label>Street Address</label><input id="co-street" type="text" placeholder="123 Main St, Apt 4"></div>
            <div class="form-group"><label>City</label><input id="co-city" type="text" placeholder="City"></div>
            <div class="form-group"><label>ZIP Code</label><input id="co-zip" type="text" placeholder="ZIP"></div>
          </div>
        </div>

        <button class="btn btn-primary" style="width:100%;padding:1rem;font-size:1rem;" id="checkoutBtn"
          onclick="Checkout.placeOrder(${total})">
          ✅ Place Order — ₹${total.toFixed(2)}
        </button>
      </div>`;

    // Close on overlay click
    overlay.addEventListener('click', (e) => { if (e.target === overlay) Checkout.close(); });
    document.body.appendChild(overlay);
    setTimeout(() => overlay.classList.add('active'), 10);
    this.updatePaymentUI();
  },

  updatePaymentUI() {
    const walletSection = document.getElementById('walletSection');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const user = Auth.getUser();
    const credits = user.credits || 0;
    const items = Cart.getItems();
    const subtotal = Cart.getSubtotal();
    const shipping = subtotal >= 500 ? 0 : 29.99;
    const total = +(subtotal + shipping + (subtotal * 0.08)).toFixed(2);
    const canAffordWallet = credits >= total;

    if (this.selectedPaymentMethod === 'wallet') {
      walletSection.style.display = 'block';
      checkoutBtn.textContent = canAffordWallet ? '✅ Place Order — ₹' + total.toFixed(2) : '⚠️ Insufficient Credits';
      checkoutBtn.disabled = !canAffordWallet;
    } else {
      walletSection.style.display = 'none';
      checkoutBtn.textContent = '📦 Place Order — Pay on Delivery';
      checkoutBtn.disabled = false;
    }
  },

  placeOrder(total) {
    const user = Auth.getUser();
    if (!user || !user.id) {
      Toast.show('Please login to place an order.', 'error');
      return;
    }

    const street = document.getElementById('co-street')?.value?.trim();
    const city   = document.getElementById('co-city')?.value?.trim();
    const name   = document.getElementById('co-name')?.value?.trim();

    if (!street || !city || !name) {
      Toast.show('Please fill in your delivery address.', 'error');
      return;
    }

    const address = {
      name,
      phone: document.getElementById('co-phone')?.value?.trim() || '',
      street,
      city,
      zip: document.getElementById('co-zip')?.value?.trim() || '',
    };

    const items = Cart.getItems();
    if (!items.length) {
      Toast.show('Your cart is empty.', 'error');
      return;
    }

    // Re-calculate total from current cart to avoid stale data
    const subtotal = Cart.getSubtotal();
    const shipping = subtotal >= 500 ? 0 : 29.99;
    const tax      = +(subtotal * 0.08).toFixed(2);
    const finalTotal = +(subtotal + shipping + tax).toFixed(2);

    // Handle payment based on selected method
    if (this.selectedPaymentMethod === 'wallet') {
      // Deduct credits for wallet payment
      const success = Auth.deductCredits(finalTotal);
      if (!success) { Toast.show('Insufficient credits.', 'error'); return; }
    }

    // Save order to localStorage with payment method
    const order = Orders.create(user.id, user.name, user.email, items, finalTotal, address, this.selectedPaymentMethod);

    // Clear cart
    Cart.clearCart();
    this.close();

    const paymentText = this.selectedPaymentMethod === 'cod' ? ' (COD)' : '';
    Toast.show('Order ' + order.id + ' placed! 🎉' + paymentText, 'success');
    setTimeout(() => {
      const isInPages = window.location.pathname.includes('/pages/');
      window.location.href = isInPages ? 'dashboard.html' : 'pages/dashboard.html';
    }, 1200);
  }
};

window.Checkout = Checkout;

/* ---- Credit top-up modal ---- */
const CreditModal = {
  selectedPaymentMethod: null,
  
  open() {
    if (!Auth.isAuthenticated()) {
      Toast.show('Please login first.', 'info');
      return;
    }
    const old = document.getElementById('creditModal');
    if (old) old.remove();

    this.selectedPaymentMethod = null; // Reset
    this.renderPaymentMethodScreen();
  },

  renderPaymentMethodScreen() {
    const user = Auth.getUser();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'creditModal';
    overlay.innerHTML = `
      <div class="modal" style="max-width:450px;">
        <button class="modal-close" onclick="CreditModal.close()">✕</button>
        <div class="modal-title">💳 Add Credits</div>
        <p style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:var(--space-lg);">Select your preferred payment method:</p>
        
        <div class="payment-method-selector">
          <div class="payment-option">
            <input type="radio" id="payment-upi" name="addCreditPayment" value="upi" onchange="CreditModal.selectPaymentMethod('upi')">
            <label for="payment-upi" class="payment-label">
              <span class="payment-icon">📱</span>
              <div>
                <span class="payment-title">UPI</span>
                <span class="payment-desc">Google Pay, PhonePe, Paytm</span>
              </div>
            </label>
          </div>
          
          <div class="payment-option">
            <input type="radio" id="payment-netbanking" name="addCreditPayment" value="netbanking" onchange="CreditModal.selectPaymentMethod('netbanking')">
            <label for="payment-netbanking" class="payment-label">
              <span class="payment-icon">🏦</span>
              <div>
                <span class="payment-title">Net Banking</span>
                <span class="payment-desc">Direct bank transfer</span>
              </div>
            </label>
          </div>
        </div>

        <button class="btn btn-primary" style="width:100%;padding:0.8rem;margin-top:var(--space-lg);" id="continueBtn" disabled onclick="CreditModal.renderAmountScreen()">
          Continue →
        </button>
        <p style="font-size:0.78rem;color:var(--text-muted);margin-top:var(--space-md);text-align:center;">This is a demo store. No real payment processed.</p>
      </div>`;

    overlay.addEventListener('click', (e) => { if (e.target === overlay) CreditModal.close(); });
    document.body.appendChild(overlay);
    setTimeout(() => overlay.classList.add('active'), 10);
  },

  selectPaymentMethod(method) {
    this.selectedPaymentMethod = method;
    const continueBtn = document.getElementById('continueBtn');
    if (continueBtn) {
      continueBtn.disabled = false;
    }
  },

  renderAmountScreen() {
    if (!this.selectedPaymentMethod) {
      Toast.show('Please select a payment method', 'info');
      return;
    }

    const old = document.getElementById('creditModal');
    if (old) old.remove();

    const user = Auth.getUser();
    const methodIcon = this.selectedPaymentMethod === 'upi' ? '📱' : '🏦';
    const methodName = this.selectedPaymentMethod === 'upi' ? 'UPI' : 'Net Banking';

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'creditModal';
    overlay.innerHTML = `
      <div class="modal" style="max-width:400px;">
        <button class="modal-close" onclick="CreditModal.close()">✕</button>
        <div class="modal-title">💳 Add Credits</div>
        
        <div class="credit-wallet">
          <div class="cw-label">Current Balance</div>
          <div class="cw-amount" id="creditModalBalance">₹${(user.credits||0).toFixed(2)}</div>
        </div>

        <div style="background:var(--bg-elevated);border-radius:var(--radius-md);padding:var(--space-md);margin-bottom:var(--space-lg);border:1px solid var(--border);">
          <div style="display:flex;align-items:center;gap:8px;font-size:0.9rem;color:var(--text-secondary);">
            <span>${methodIcon}</span>
            <span><strong>Payment via:</strong> ${methodName}</span>
          </div>
        </div>

        <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:var(--space-md);">Select an amount to add to your wallet:</p>
        <div class="credit-add-row">
          ${[10,25,50,100].map(amt => `<button onclick="CreditModal.add(${amt})">+₹${amt}</button>`).join('')}
        </div>
        <div class="credit-add-row">
          ${[200,500,1000,2000].map(amt => `<button onclick="CreditModal.add(${amt})">+₹${amt}</button>`).join('')}
        </div>

        <button class="btn btn-outline" style="width:100%;padding:0.6rem;margin-top:var(--space-md);" onclick="CreditModal.renderPaymentMethodScreen()">
          ← Back
        </button>

        <p style="font-size:0.78rem;color:var(--text-muted);margin-top:var(--space-md);text-align:center;">This is a demo store. No real payment processed.</p>
      </div>`;

    overlay.addEventListener('click', (e) => { if (e.target === overlay) CreditModal.close(); });
    document.body.appendChild(overlay);
    setTimeout(() => overlay.classList.add('active'), 10);
  },

  add(amount) {
    Auth.addCredits(amount);
    const user = Auth.getUser();
    const el = document.getElementById('creditModalBalance');
    if (el) el.textContent = '₹' + (user.credits||0).toFixed(2);
    // Refresh any credit displays on page
    document.querySelectorAll('.live-credit-display').forEach(el => {
      el.textContent = '₹' + (user.credits||0).toFixed(2);
    });
    Toast.show('₹' + amount + ' added to wallet! 🎉', 'success');
  },

  close() {
    const m = document.getElementById('creditModal');
    if (m) m.classList.remove('active');
    setTimeout(() => { const m = document.getElementById('creditModal'); if(m) m.remove(); }, 300);
  }
};

window.CreditModal = CreditModal;