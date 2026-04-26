/* ============================================
   CATEGORY FILTER COMPONENT
   Reusable Professional Component
   ============================================ */

/*
  OVERVIEW:
  - Off-white base theme (#F8F7F4)
  - Category-specific accent colors using color psychology
  - Minimal design with subtle accents
  - Smooth transitions and hover states

  FEATURES:
  1. Color Psychology Accents:
     - Electronics: Blue (#2563EB) - Trust, technology
     - Fashion: Violet (#A855F7) - Creativity, style
     - Home & Kitchen: Olive Green (#65A30D) - Nature, warmth
     - Sports & Outdoors: Orange (#F97316) - Energy, activity

  2. Visual Feedback:
     - Unselected: White background, gray border
     - Hover: Light tinted background (category color -50)
     - Selected: Color-specific left border + light background
     - Checkbox color matches category

  3. Accessibility:
     - Proper label-input association
     - Keyboard accessible
     - Clear visual hierarchy
     - High contrast text
*/

/* ============================================
   HTML STRUCTURE
   ============================================ */

/*
<div class="categories-filter-container">
  <div class="categories-list">
    <label class="category-filter-item" data-category="Electronics">
      <input type="checkbox" name="category" value="Electronics">
      <span class="category-filter-icon">💻</span>
      <span class="category-filter-label">Electronics</span>
    </label>
    
    <label class="category-filter-item" data-category="Fashion">
      <input type="checkbox" name="category" value="Fashion">
      <span class="category-filter-icon">👕</span>
      <span class="category-filter-label">Fashion</span>
    </label>
    
    <label class="category-filter-item" data-category="Home & Kitchen">
      <input type="checkbox" name="category" value="Home & Kitchen">
      <span class="category-filter-icon">🏠</span>
      <span class="category-filter-label">Home & Kitchen</span>
    </label>
    
    <label class="category-filter-item" data-category="Sports & Outdoors">
      <input type="checkbox" name="category" value="Sports & Outdoors">
      <span class="category-filter-icon">⚽</span>
      <span class="category-filter-label">Sports & Outdoors</span>
    </label>
  </div>
</div>
*/

/* ============================================
   USAGE EXAMPLE IN JAVASCRIPT
   ============================================ */

/*
// Get selected categories
const selected = CategoryFilter.getSelectedCategories();
// Returns: ['Electronics', 'Fashion']

// Select a specific category
CategoryFilter.selectCategory('Electronics');

// Clear all selections
CategoryFilter.clearAllCategories();

// Get category metadata
const categories = CategoryFilter.getCategories();
// Returns array with name, color, icon for each category

// Handle filter changes
document.addEventListener('change', (e) => {
  if (e.target.name === 'category') {
    const selected = CategoryFilter.getSelectedCategories();
    Products.applyFilters(); // Filter products
  }
});
*/

/* ============================================
   COLOR REFERENCE
   ============================================ */

/*
Electronics (Blue):
  - Primary: #2563EB
  - Checkbox accent: #2563EB
  - Border: #2563EB
  - Selected bg: #EFF6FF (light blue -50)
  - Hover bg: #F0F9FF (lighter blue)

Fashion (Violet):
  - Primary: #A855F7
  - Checkbox accent: #A855F7
  - Border: #A855F7
  - Selected bg: #FAF5FF (light purple -50)
  - Hover bg: #FDF4FF (lighter purple)

Home & Kitchen (Olive Green):
  - Primary: #65A30D
  - Checkbox accent: #65A30D
  - Border: #65A30D
  - Selected bg: #F7FEE7 (light green -50)
  - Hover bg: #F9FCED (lighter green)

Sports & Outdoors (Orange):
  - Primary: #F97316
  - Checkbox accent: #F97316
  - Border: #F97316
  - Selected bg: #FFEDD5 (light orange -50)
  - Hover bg: #FFFBEB (lighter orange)

Base Theme:
  - Container bg: #F8F7F4
  - Item bg (default): #FFFFFF
  - Border: #E5E7EB
  - Text: #1F2937
*/

/* ============================================
   CUSTOMIZATION GUIDE
   ============================================ */

/*
To add a new category:

1. Add category to HTML:
   <label class="category-filter-item" data-category="Books">
     <input type="checkbox" name="category" value="Books">
     <span class="category-filter-icon">📚</span>
     <span class="category-filter-label">Books</span>
   </label>

2. Add color palette in categories.css:
   Books → Teal (#0891B2)
   
   .category-filter-item[data-category="Books"] input[type="checkbox"] {
     accent-color: #0891B2;
   }
   
   .category-filter-item[data-category="Books"]:has(input:checked) {
     border-left-color: #0891B2;
     background: #ECFDF5;
   }
   
   .category-filter-item[data-category="Books"]:hover:not(:has(input:checked)) {
     background: #F0FDFA;
   }

3. Update CategoryFilter.js:
   const CATEGORIES = [
     { name: 'Electronics', color: '#2563EB', icon: '💻' },
     { name: 'Books', color: '#0891B2', icon: '📚' },
     // ...
   ];
*/

/* ============================================
   RESPONSIVE BEHAVIOR
   ============================================ */

/*
Mobile (< 768px):
- Padding: 10px 12px (reduced)
- Font size: 0.9rem
- Icon size: 1rem
- Gap: 10px
- Touch targets maintained at 40px minimum

Tablet (768px - 1024px):
- Standard padding: 12px 14px
- Font size: 0.95rem
- Full interactive experience

Desktop (> 1024px):
- Standard padding: 12px 14px
- Font size: 0.95rem
- Smooth hover animations
*/
