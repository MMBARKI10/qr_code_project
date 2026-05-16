const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Scan = require('../models/Scan');
const geoip = require('geoip-lite');
const UAParser = require('ua-parser-js');

function frontendBaseUrl() {
  const raw = process.env.FRONTEND_URL?.trim();
  if (raw) return raw.replace(/\/$/, '');
  return 'http://localhost:3000';
}

function clientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.length > 0) {
    return xf.split(',')[0].trim();
  }
  return req.socket.remoteAddress;
}

router.get('/:qrCodeId', async (req, res) => {
  try {
    const { qrCodeId } = req.params;
    const product = await Product.findOne({ where: { qrCodeId, isActive: true } });

    if (!product) {
      return res.status(404).send('Product not found or inactive');
    }

    // Analytics Tracking
    const ip = clientIp(req);
    console.log('--- New Scan Request ---');
    console.log('IP:', ip);
    
    const geo = geoip.lookup(ip);
    console.log('Geo:', geo);
    
    const parser = new UAParser(req.headers['user-agent']);
    const device = parser.getResult();
    console.log('Device:', device.device.type || 'Desktop');

    const scanData = {
      productId: product.id,
      country: geo ? geo.country : 'Unknown',
      device: {
        type: device.device.type || 'Desktop',
        os: device.os.name,
        browser: device.browser.name
      },
      ip,
      userAgent: req.headers['user-agent']
    };

    console.log('Attempting to create scan record...');
    try {
      await Scan.create(scanData);
      console.log('Scan record created successfully.');
    } catch (dbError) {
      console.error('Database Error during Scan creation:', dbError);
      // We still redirect even if analytics fails
    }

    const frontendUrl = `${frontendBaseUrl()}/product/${product.id}`;
    console.log('Redirecting to:', frontendUrl);
    res.redirect(frontendUrl);

  } catch (error) {
    console.error('GLOBAL SCAN ERROR:', error);
    res.status(500).send('Internal Server Error');
  }
});

module.exports = router;
