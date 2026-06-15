const express = require('express');
const router = express.Router();
const { stmts, db } = require('../db');

// GET /api/videos - List all videos with optional filters
router.get('/', (req, res) => {
  const { platform, tag, search, page = 1, limit = 30 } = req.query;
  
  let query = 'SELECT * FROM videos WHERE 1=1';
  let countQuery = 'SELECT COUNT(*) as total FROM videos WHERE 1=1';
  const params = [];
  const countParams = [];

  if (platform && platform !== 'all') {
    query += ' AND platform = ?';
    countQuery += ' AND platform = ?';
    params.push(platform);
    countParams.push(platform);
  }

  if (tag && tag !== 'all') {
    query += ' AND tag = ?';
    countQuery += ' AND tag = ?';
    params.push(tag);
    countParams.push(tag);
  }

  if (search) {
    query += ' AND (title LIKE ? OR author LIKE ?)';
    countQuery += ' AND (title LIKE ? OR author LIKE ?)';
    const searchPattern = `%${search}%`;
    params.push(searchPattern, searchPattern);
    countParams.push(searchPattern, searchPattern);
  }

  query += ' ORDER BY created_at DESC';

  // Pagination
  const offset = (parseInt(page) - 1) * parseInt(limit);
  query += ' LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  const videos = db.prepare(query).all(...params);
  const total = db.prepare(countQuery).get(...countParams).total;

  res.json({
    data: videos,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      totalPages: Math.ceil(total / parseInt(limit))
    }
  });
});

// GET /api/videos/:id - Get single video
router.get('/:id', (req, res) => {
  const video = stmts.getVideoById.get(req.params.id);
  if (!video) return res.status(404).json({ error: 'Video not found' });
  res.json(video);
});

// POST /api/videos - Create or update video
router.post('/', (req, res) => {
  const { id, platform, title, author, tag, url, videoUrl, cover, thumb, externalId } = req.body;

  if (!title || !platform) {
    return res.status(400).json({ error: 'title and platform are required' });
  }

  const videoId = id || `${platform}_${Date.now()}`;

  try {
    stmts.insertVideo.run({
      id: videoId,
      platform,
      title,
      author: author || '',
      tag: tag || '',
      url: url || '',
      video_url: videoUrl || '',
      cover: cover || '',
      thumb: thumb || '',
      external_id: externalId || ''
    });

    const video = stmts.getVideoById.get(videoId);
    res.status(201).json({ message: 'Video saved', data: video });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/videos/:id - Delete single video
router.delete('/:id', (req, res) => {
  const result = stmts.deleteVideo.run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Video not found' });
  res.json({ message: 'Video deleted' });
});

// POST /api/videos/bulk-delete - Delete multiple videos
router.post('/bulk-delete', (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'ids array is required' });
  }

  const deleteStmt = db.prepare('DELETE FROM videos WHERE id = ?');
  const deleteMany = db.transaction((ids) => {
    let count = 0;
    for (const id of ids) {
      const result = deleteStmt.run(id);
      count += result.changes;
    }
    return count;
  });

  const deleted = deleteMany(ids);
  res.json({ message: `Deleted ${deleted} videos` });
});

// POST /api/videos/import - Import videos from JSON
router.post('/import', (req, res) => {
  const { videos } = req.body;
  if (!Array.isArray(videos)) {
    return res.status(400).json({ error: 'videos array is required' });
  }

  const importTx = db.transaction((videos) => {
    let added = 0;
    for (const v of videos) {
      const result = stmts.insertVideo.run({
        id: v.id || `${v.platform}_${Date.now()}_${Math.random()}`,
        platform: v.platform || 'xhs',
        title: v.title || '',
        author: v.author || '',
        tag: v.tag || '',
        url: v.url || '',
        video_url: v.videoUrl || v.video_url || '',
        cover: v.cover || '',
        thumb: v.thumb || '',
        external_id: v.externalId || v.external_id || ''
      });
      if (result.changes > 0) added++;
    }
    return added;
  });

  try {
    const added = importTx(videos);
    res.json({ message: `Imported ${added} videos`, added });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
