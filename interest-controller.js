// controllers/interest-controller.js
const Interest = require('../models/interest');

// GET /api/interest/getAll?search=&page=1&limit=50&onlyActive=true
exports.getInterests = async (req, res) => {
  try {
    const {
      search = '',
      page = 1,
      limit = 50,
      onlyActive = 'true',
    } = req.query;

    const q = {};
    if (search) {
      q.$or = [
        { code: new RegExp(search, 'i') },
        { name: new RegExp(search, 'i') },
      ];
    }
    if (onlyActive === 'true') q.isActive = true;

    const skip = (Math.max(+page, 1) - 1) * Math.max(+limit, 1);

    const [items, total] = await Promise.all([
      Interest.find(q).sort({ name: 1 }).skip(skip).limit(+limit),
      Interest.countDocuments(q),
    ]);

    res.json({
      items,
      total,
      page: +page,
      pages: Math.ceil(total / Math.max(+limit, 1)),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Admin/internal only: bulk upsert by `code`
exports.seedInterests = async (req, res) => {
  try {
    const apiKey = req.get('x-api-key');
    if (!process.env.MASTER_API_KEY || apiKey !== process.env.MASTER_API_KEY) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { items } = req.body; // [{ code, name, description?, isActive? }, ...]
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'items must be a non-empty array' });
    }

    const ops = items.map((it) => ({
      updateOne: {
        filter: { code: String(it.code).trim().toLowerCase() },
        update: {
          $set: {
            code: String(it.code).trim().toLowerCase(),
            name: String(it.name).trim(),
            description: it.description?.trim() || '',
            isActive: typeof it.isActive === 'boolean' ? it.isActive : true,
            updatedOn: new Date(),
          },
          $setOnInsert: { createdOn: new Date() },
        },
        upsert: true,
      },
    }));

    const result = await Interest.bulkWrite(ops, { ordered: false });
    res.status(200).json({ message: 'Seed complete', result });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
