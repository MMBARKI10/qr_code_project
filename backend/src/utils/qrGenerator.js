const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

/**
 * Generates a dynamic QR code for a product
 * @param {string} qrCodeId - The unique ID for the dynamic link
 * @returns {Promise<string>} - The QR code data URL (Base64)
 */
function publicApiOrigin() {
  const raw =
    process.env.PUBLIC_API_URL?.trim() ||
    process.env.BACKEND_URL?.trim() ||
    "http://localhost:8000";
  return raw.replace(/\/$/, "");
}

const generateDynamicQR = async (qrCodeId) => {
  const dynamicUrl = `${publicApiOrigin()}/scan/${qrCodeId}`;
  
  // Custom styling for the QR code
  const options = {
    errorCorrectionLevel: 'H',
    type: 'image/png',
    quality: 0.92,
    margin: 1,
    color: {
      dark: '#1B4332', // Oasis Green
      light: '#FAF9F6' // Off White
    }
  };

  return await QRCode.toDataURL(dynamicUrl, options);
};

module.exports = { generateDynamicQR };
