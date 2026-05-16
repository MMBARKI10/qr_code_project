const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { generateDynamicQR } = require('../utils/qrGenerator');
const {
  createProductImageUpload,
  persistProductImage,
} = require('../utils/imageStorage');
const { v4: uuidv4 } = require('uuid');

const upload = createProductImageUpload();

// Create Product
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const productData = JSON.parse(req.body.data);
    const qrCodeId = uuidv4();
    const image = req.file ? await persistProductImage(req.file) : null;

    const newProduct = await Product.create({
      ...productData,
      qrCodeId,
      image,
    });

    res.status(201).json(newProduct);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get All Products
router.get('/', async (req, res) => {
  try {
    const products = await Product.findAll({ order: [['createdAt', 'DESC']] });
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Single Product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update Product
router.put('/:id', upload.single('image'), async (req, res) => {
  try {
    const productData = JSON.parse(req.body.data);
    if (req.file) {
      productData.image = await persistProductImage(req.file);
    }

    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const updatedProduct = await product.update(productData);
    res.json(updatedProduct);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete Product
router.delete('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    await product.destroy();
    res.json({ message: 'Product deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate/Get QR Code for Product
router.get('/:id/qr', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    
    const qrDataUrl = await generateDynamicQR(product.qrCodeId);
    res.json({ qrDataUrl });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
