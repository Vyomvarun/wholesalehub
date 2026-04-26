const path = require('path');
const fs = require('fs');
const { asyncHandler } = require('../middleware/errorMiddleware');
const Product = require('../models/productModel');
const mongoose = require('mongoose');

// Helper to check if DB is connected
const isDbConnected = () => mongoose.connection.readyState === 1;

// Helper to get local data
const getLocalProducts = () => {
  const dataPath = path.join(__dirname, '../data/products.json');
  return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
};

/**
 * @desc    Fetch all products
 * @route   GET /api/products
 * @access  Public
 */
const getProducts = asyncHandler(async (req, res) => {
  const { category, role, gender, search } = req.query;

  if (isDbConnected()) {
    const query = {};
    if (category) query.category = category;
    if (role) query.role = role;
    if (gender) query.gender = gender;
    if (search) query.name = { $regex: search, $options: 'i' };

    const products = await Product.find(query);
    return res.json(products);
  }

  // Fallback to local data
  let products = getLocalProducts();

  if (category) {
    products = products.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }
  if (role) {
    products = products.filter(p => p.role.toLowerCase() === role.toLowerCase());
  }
  if (gender) {
    products = products.filter(p => (p.gender || '').toLowerCase() === gender.toLowerCase());
  }
  if (search) {
    const q = search.toLowerCase();
    products = products.filter(p => p.name.toLowerCase().includes(q));
  }

  res.json(products);
});

/**
 * @desc    Fetch single product
 * @route   GET /api/products/:id
 * @access  Public
 */
const getProductById = asyncHandler(async (req, res) => {
  if (isDbConnected()) {
    const product = await Product.findById(req.params.id);
    if (product) return res.json(product);
  } else {
    const products = getLocalProducts();
    const product = products.find(p => p.id === req.params.id);
    if (product) return res.json(product);
  }

  res.status(404);
  throw new Error('Product not found');
});

/**
 * @desc    Create a product
 * @route   POST /api/products
 * @access  Private/Admin
 */
const createProduct = asyncHandler(async (req, res) => {
  if (!isDbConnected()) {
    res.status(503);
    throw new Error('Database not connected. Cannot create products.');
  }

  const { name, price, description, image, images, category, role, gender, countInStock } = req.body;
  const product = new Product({ name, price, description, image, images, category, role, gender, countInStock });
  const createdProduct = await product.save();
  res.status(201).json(createdProduct);
});

module.exports = {
  getProducts,
  getProductById,
  createProduct,
};
