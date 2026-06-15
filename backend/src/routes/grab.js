const express = require('express');
const router = express.Router();
const { stmts, db } = require('../db');

const GRAB_SERVER = process.env.GRAB_SERVER || 'http://10.4.95.80:18801';

// GET /api/grab/status - Check grab server status
router.get('/status', async (req, res) => {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    
    const response = await fetch(`${GRAB_SERVER}/status`, {
      signal: controller.signal
    });
    clearTimeout(timeout);
    
    const data = await response.json();
    res.json({ connected: true, data });
  } catch (err) {
    res.json({ connected: false, error: err.message });
  }
});

// POST /api/grab/sync - Trigger sync from grab server
router.post('/sync', async (req, res) => {
  try {
    // Fetch videos from grab server
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    
    const response = await fetch(`${GRAB_SERVER}/videos`, {
      signal: controller.signal
    });
    clearTimeout(timeout);

    const grabVideos = await response.json();
    const videosArray = Array.isArray(grabVideos) ? grabVideos : (grabVideos.videos || []);

    // Import new videos (skip existing)
    const importTx = db.transaction((videos) => {
      let added = 0;
      let skipped = 0;
      for (const v of videos) {
        const existing = stmts.getVideoById.get(v.id);
        if (existing) {
          skipped++;
          continue;
        }
        stmts.insertVideo.run({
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
        added++;
      }
      return { added, skipped };
    });

    const { added, skipped } = importTx(videosArray);

    // Log the grab
    stmts.insertGrabLog.run('grab-server', 'success', videosArray.length, added, null);

    res.json({
      message: `Sync complete: ${added} new, ${skipped} existing`,
      added,
      skipped,
      total: videosArray.length
    });
  } catch (err) {
    stmts.insertGrabLog.run('grab-server', 'error', 0, 0, err.message);
    res.status(500).json({ error: `Sync failed: ${err.message}` });
  }
});

// GET /api/grab/logs - Get grab history
router.get('/logs', (req, res) => {
  const logs = stmts.getRecentGrabLogs.all();
  res.json({ data: logs });
});

module.exports = router;
