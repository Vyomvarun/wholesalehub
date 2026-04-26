const mongoose = require('mongoose');

const productSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a product name'],
    },
    price: {
      type: Number,
      required: [true, 'Please add a price'],
    },
    category: {
      type: String,
      required: [true, 'Please add a category'],
    },
    image: {
      type: String,
      required: [true, 'Please add an image URL'],
    },
    images: [
      {
        type: String,
      },
    ],
    description: {
      type: String,
      required: [true, 'Please add a description'],
    },
    role: {
      type: String,
      enum: ['retailer', 'wholesaler'],
      default: 'retailer',
    },
    gender: {
      type: String,
      enum: ['Men', 'Women', 'Kids', 'Unisex'],
      default: 'Unisex',
    },
    bulkPricing: [
      {
        minQty: { type: Number, required: true },
        price: { type: Number, required: true },
      },
    ],
    countInStock: {
      type: Number,
      default: 0,
    },
    rating: {
      type: Number,
      default: 0,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
