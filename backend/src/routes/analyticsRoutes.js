const express = require('express');
const router = express.Router();
const Scan = require('../models/Scan');
const Product = require('../models/Product');
const { Op, fn, col } = require('sequelize');

const FR_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

function utcDayKey(d) {
  return d.toISOString().slice(0, 10);
}

/** Agrégats pour le tableau de bord admin (cartes + courbes 7 jours). */
router.get('/dashboard', async (req, res) => {
  try {
    const now = new Date();
    const endDay = new Date(now);
    endDay.setUTCHours(0, 0, 0, 0);

    const rangeStart = new Date(endDay);
    rangeStart.setUTCDate(rangeStart.getUTCDate() - 13);

    const [
      activeProducts,
      totalProducts,
      totalScans,
      marketsTargeted,
      productsTouched,
      dayRows,
    ] = await Promise.all([
      Product.count({ where: { isActive: true } }),
      Product.count(),
      Scan.count(),
      Scan.count({
        distinct: true,
        col: 'country',
      }),
      Scan.count({
        distinct: true,
        col: 'productId',
      }),
      Scan.findAll({
        attributes: [
          [fn('DATE', col('createdAt')), 'day'],
          [fn('COUNT', col('id')), 'scans'],
        ],
        where: {
          createdAt: {
            [Op.gte]: rangeStart,
          },
        },
        group: [fn('DATE', col('createdAt'))],
        order: [[fn('DATE', col('createdAt')), 'ASC']],
        raw: true,
      }),
    ]);

    const conversionRate =
      activeProducts > 0
        ? Math.min(100, Math.round((productsTouched / activeProducts) * 100))
        : 0;

    const normalizeDayKey = (rowDay) => {
      if (!rowDay) return '';
      if (rowDay instanceof Date) return utcDayKey(rowDay);
      const s = String(rowDay);
      return s.length >= 10 ? s.slice(0, 10) : s;
    };

    const countByDay = {};
    for (const row of dayRows) {
      countByDay[normalizeDayKey(row.day)] = Number(row.scans) || 0;
    }

    const buildSeries = (offsetFromCurrentWeekEnd) => {
      const out = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(endDay);
        d.setUTCDate(d.getUTCDate() - offsetFromCurrentWeekEnd - i);
        const k = utcDayKey(d);
        const dow = d.getUTCDay();
        out.push({
          name: FR_SHORT[dow],
          date: k,
          scans: countByDay[k] || 0,
        });
      }
      return out;
    };

    const last7Days = buildSeries(0);
    const prev7Days = buildSeries(7);

    const sumSeries = (arr) => arr.reduce((a, b) => a + b.scans, 0);
    const currentSum = sumSeries(last7Days);
    const prevSum = sumSeries(prev7Days);

    let weekTrend = 'flat';
    if (currentSum > prevSum) weekTrend = 'up';
    else if (currentSum < prevSum) weekTrend = 'down';

    const weekChangePct =
      prevSum === 0
        ? currentSum > 0
          ? 100
          : 0
        : Math.round(((currentSum - prevSum) / prevSum) * 100);

    res.json({
      totalScans,
      totalProducts,
      activeProducts,
      marketsTargeted,
      conversionRate,
      last7Days,
      weekTrend,
      weekChangePct,
      current7DaysScans: currentSum,
      prev7DaysScans: prevSum,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get overall stats
router.get('/stats', async (req, res) => {
  try {
    const totalScans = await Scan.count();
    const totalProducts = await Product.count();
    
    // Scans by country
    const countryStats = await Scan.findAll({
      attributes: ['country', [fn('COUNT', col('id')), 'count']],
      group: ['country'],
      order: [[fn('COUNT', col('id')), 'DESC']]
    });

    // Scans by device type (handling JSON field)
    // Note: This syntax depends on MySQL version, but for a general approach:
    const deviceStats = await Scan.findAll({
      attributes: [
        [fn('JSON_EXTRACT', col('device'), '$.type'), 'deviceType'],
        [fn('COUNT', col('id')), 'count']
      ],
      group: ['deviceType']
    });

    // Scans over time (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const timeStats = await Scan.findAll({
      attributes: [
        [fn('DATE', col('createdAt')), 'date'],
        [fn('COUNT', col('id')), 'count']
      ],
      where: {
        createdAt: {
          [Op.gte]: sevenDaysAgo
        }
      },
      group: ['date'],
      order: [['date', 'ASC']]
    });

    res.json({
      totalScans,
      totalProducts,
      countryStats,
      deviceStats,
      timeStats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get stats for a specific product
router.get('/stats/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const scans = await Scan.findAll({ 
      where: { productId },
      order: [['createdAt', 'DESC']]
    });
    res.json(scans);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
