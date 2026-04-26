/**
 * Reviews Module
 * Per-product reviews stored in localStorage.
 */

const Reviews = {
  KEY: 'wholesalehub_reviews',

  getAll() {
    try { return JSON.parse(localStorage.getItem(this.KEY) || '{}'); }
    catch { return {}; }
  },

  forProduct(productId) {
    const all = this.getAll();
    return all[productId] || [];
  },

  add(productId, userId, userName, rating, text) {
    const all = this.getAll();
    if (!all[productId]) all[productId] = [];

    // One review per user per product
    const existing = all[productId].findIndex(r => r.userId === userId);
    const review = {
      id: 'rev_' + Date.now(),
      userId, userName, rating,
      text: text.trim(),
      date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
    };

    if (existing > -1) {
      all[productId][existing] = review; // update
    } else {
      all[productId].unshift(review);
    }

    localStorage.setItem(this.KEY, JSON.stringify(all));
    return review;
  },

  summary(productId) {
    const reviews = this.forProduct(productId);
    if (!reviews.length) return { avg: 0, count: 0, dist: { 5:0,4:0,3:0,2:0,1:0 } };
    const dist = { 5:0,4:0,3:0,2:0,1:0 };
    let sum = 0;
    reviews.forEach(r => { sum += r.rating; dist[r.rating] = (dist[r.rating]||0)+1; });
    return { avg: (sum / reviews.length).toFixed(1), count: reviews.length, dist };
  },

  /** Render star picker HTML */
  starPickerHTML(prefix='rp') {
    return `<div class="star-picker" id="${prefix}-stars" data-rating="0">
      <span class="sp-star" data-v="1">★</span>
      <span class="sp-star" data-v="2">★</span>
      <span class="sp-star" data-v="3">★</span>
      <span class="sp-star" data-v="4">★</span>
      <span class="sp-star" data-v="5">★</span>
    </div>`;
  },

  /** Init star picker interactions */
  initStarPicker(pickerId) {
    const picker = document.getElementById(pickerId);
    if (!picker) return;
    const stars = picker.querySelectorAll('.sp-star');
    stars.forEach(star => {
      star.addEventListener('click', () => {
        const val = parseInt(star.dataset.v);
        picker.dataset.rating = val;
        stars.forEach(s => s.classList.toggle('lit', parseInt(s.dataset.v) <= val));
      });
      star.addEventListener('mouseenter', () => {
        const val = parseInt(star.dataset.v);
        stars.forEach(s => s.classList.toggle('lit', parseInt(s.dataset.v) <= val));
      });
    });
    picker.addEventListener('mouseleave', () => {
      const cur = parseInt(picker.dataset.rating || 0);
      stars.forEach(s => s.classList.toggle('lit', parseInt(s.dataset.v) <= cur));
    });
  },

  starsHTML(rating) {
    let h = '';
    for (let i = 1; i <= 5; i++) h += i <= Math.round(rating) ? '★' : '☆';
    return h;
  },

  /** Full reviews section HTML for a product page */
  renderSection(productId, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const user = window.Auth ? Auth.getUser() : null;
    const summary = this.summary(productId);
    const reviews = this.forProduct(productId);

    // Build bar data
    const bars = [5,4,3,2,1].map(n => {
      const count = summary.dist[n] || 0;
      const pct = summary.count ? Math.round((count/summary.count)*100) : 0;
      return `<div class="rbar-row">
        <span class="rlabel">${n}★</span>
        <div class="rbar-track"><div class="rbar-fill" style="width:${pct}%"></div></div>
        <span class="rcount">${count}</span>
      </div>`;
    }).join('');

    const reviewFormHTML = user && !Auth.isAdmin() ? `
      <div class="review-form">
        <h3>Write a Review</h3>
        ${this.starPickerHTML('rp')}
        <textarea class="review-textarea" id="reviewText" placeholder="Share your experience with this product..." rows="3"></textarea>
        <button class="btn btn-primary btn-sm" style="margin-top:10px;" onclick="submitReview(${productId})">Submit Review</button>
      </div>` : (!user ? `<div style="padding:16px;background:var(--bg-elevated);border-radius:var(--radius-md);margin-bottom:var(--space-xl);font-size:0.9rem;color:var(--text-secondary);">
        <a href="login.html" style="color:var(--primary-light);font-weight:600;">Login</a> to write a review.
      </div>` : '');

    const reviewsHTML = reviews.length ? reviews.map(r => `
      <div class="review-card">
        <div class="review-card-header">
          <div class="reviewer-row">
            <div class="reviewer-av">${r.userName.charAt(0).toUpperCase()}</div>
            <div class="reviewer-name-row">
              <div class="rname">${r.userName}</div>
              <div class="rdate">${r.date}</div>
            </div>
          </div>
          <div class="review-stars-small">${this.starsHTML(r.rating)}</div>
        </div>
        <div class="review-body">${r.text}</div>
      </div>`).join('') : `<div style="color:var(--text-muted);font-size:0.9rem;">No reviews yet. Be the first!</div>`;

    container.innerHTML = `
      <div class="reviews-section">
        <h2>Customer Reviews</h2>
        <div class="review-summary">
          <div class="review-avg-box">
            <div class="big-num">${summary.avg || '—'}</div>
            <div class="big-stars">${summary.count ? this.starsHTML(Math.round(summary.avg)) : '☆☆☆☆☆'}</div>
            <p>${summary.count} review${summary.count !== 1 ? 's' : ''}</p>
          </div>
          <div class="review-bars">${bars}</div>
        </div>
        ${reviewFormHTML}
        <div class="review-list">${reviewsHTML}</div>
      </div>`;

    // Init star picker after render
    setTimeout(() => this.initStarPicker('rp-stars'), 50);
  }
};

window.Reviews = Reviews;

// Global helper called from inline onclick
function submitReview(productId) {
  const user = Auth.getUser();
  if (!user) { Toast.show('Please login to review.', 'error'); return; }
  const picker = document.getElementById('rp-stars');
  const rating = parseInt(picker?.dataset.rating || 0);
  const text = document.getElementById('reviewText')?.value?.trim();
  if (!rating) { Toast.show('Please select a star rating.', 'error'); return; }
  if (!text || text.length < 5) { Toast.show('Please write at least a sentence.', 'error'); return; }
  Reviews.add(productId, user.id, user.name, rating, text);
  Toast.show('Review submitted! Thanks.', 'success');
  Reviews.renderSection(productId, 'reviewsContainer');
}