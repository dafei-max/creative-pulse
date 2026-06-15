const express = require('express');
const router = express.Router();
const { stmts, db } = require('../db');

// GET /api/creators - List all creators
router.get('/', (req, res) => {
  const { platform, search } = req.query;
  
  let query = 'SELECT * FROM creators WHERE 1=1';
  const params = [];

  if (platform && platform !== 'all') {
    query += ' AND platform = ?';
    params.push(platform);
  }

  if (search) {
    query += ' AND name LIKE ?';
    params.push(`%${search}%`);
  }

  query += ' ORDER BY name';

  const creators = db.prepare(query).all(...params);
  res.json({ data: creators });
});

// GET /api/creators/:id - Get single creator
router.get('/:id', (req, res) => {
  const creator = stmts.getCreatorById.get(req.params.id);
  if (!creator) return res.status(404).json({ error: 'Creator not found' });
  res.json(creator);
});

// POST /api/creators - Create or update creator
router.post('/', (req, res) => {
  const { id, name, platform, tags, url, avatar } = req.body;

  if (!name || !platform || !url) {
    return res.status(400).json({ error: 'name, platform, and url are required' });
  }

  // Auto-detect platform from URL if not specified
  let detectedPlatform = platform;
  if (url.includes('xiaohongshu.com') || url.includes('xhslink.com')) {
    detectedPlatform = 'xhs';
  } else if (url.includes('youtube.com') || url.includes('youtu.be')) {
    detectedPlatform = 'youtube';
  }

  // Generate ID from URL
  const creatorId = id || `${detectedPlatform}_${Date.now()}`;
  const tagsJson = Array.isArray(tags) ? JSON.stringify(tags) : (tags || '[]');

  try {
    stmts.insertCreator.run({
      id: creatorId,
      name,
      platform: detectedPlatform,
      tags: tagsJson,
      url,
      avatar: avatar || ''
    });

    const creator = stmts.getCreatorById.get(creatorId);
    res.status(201).json({ message: 'Creator saved', data: creator });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/creators/:id - Delete creator
router.delete('/:id', (req, res) => {
  const result = stmts.deleteCreator.run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Creator not found' });
  res.json({ message: 'Creator deleted' });
});

module.exports = router;
