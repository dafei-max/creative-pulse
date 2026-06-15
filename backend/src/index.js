const express = require('express');
const cors = require('cors');
const videosRouter = require('./routes/videos');
const creatorsRouter = require('./routes/creators');
const grabRouter = require('./routes/grab');
const { db } = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Stats endpoint
app.get('/api/stats', (req, res) => {
  const stats = {
    total: db.prepare('SELECT COUNT(*) as count FROM videos').get().count,
    xhs: db.prepare("SELECT COUNT(*) as count FROM videos WHERE platform = 'xhs'").get().count,
    youtube: db.prepare("SELECT COUNT(*) as count FROM videos WHERE platform = 'youtube'").get().count,
    creators: db.prepare('SELECT COUNT(*) as count FROM creators').get().count,
    tags: db.prepare('SELECT tag, COUNT(*) as count FROM videos GROUP BY tag ORDER BY count DESC').all()
  };
  res.json(stats);
});

// Routes
app.use('/api/videos', videosRouter);
app.use('/api/creators', creatorsRouter);
app.use('/api/grab', grabRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`Creative Pulse API running on http://localhost:${PORT}`);
  console.log(`Database: ${require('path').join(__dirname, '..', 'data', 'creative-pulse.db')}`);
});

module.exports = app;
