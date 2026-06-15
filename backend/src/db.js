const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'creative-pulse.db');

// Ensure data directory exists
const fs = require('fs');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS videos (
    id TEXT PRIMARY KEY,
    platform TEXT NOT NULL CHECK(platform IN ('xhs', 'youtube')),
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    tag TEXT NOT NULL,
    url TEXT NOT NULL,
    video_url TEXT,
    cover TEXT,
    thumb TEXT,
    external_id TEXT,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    updated_at INTEGER DEFAULT (strftime('%s', 'now'))
  );

  CREATE TABLE IF NOT EXISTS creators (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    platform TEXT NOT NULL CHECK(platform IN ('xhs', 'youtube')),
    tags TEXT DEFAULT '[]',
    url TEXT NOT NULL,
    avatar TEXT,
    video_count INTEGER DEFAULT 0,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    updated_at INTEGER DEFAULT (strftime('%s', 'now'))
  );

  CREATE TABLE IF NOT EXISTS grab_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL,
    status TEXT NOT NULL,
    videos_found INTEGER DEFAULT 0,
    videos_added INTEGER DEFAULT 0,
    error TEXT,
    created_at INTEGER DEFAULT (strftime('%s', 'now'))
  );
`);

// Prepared statements for videos
const stmts = {
  // Videos
  getAllVideos: db.prepare('SELECT * FROM videos ORDER BY created_at DESC'),
  getVideoById: db.prepare('SELECT * FROM videos WHERE id = ?'),
  insertVideo: db.prepare(`
    INSERT INTO videos (id, platform, title, author, tag, url, video_url, cover, thumb, external_id)
    VALUES (@id, @platform, @title, @author, @tag, @url, @video_url, @cover, @thumb, @external_id)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      author = excluded.author,
      tag = excluded.tag,
      url = excluded.url,
      video_url = excluded.video_url,
      cover = excluded.cover,
      thumb = excluded.thumb,
      external_id = excluded.external_id,
      updated_at = strftime('%s', 'now')
  `),
  deleteVideo: db.prepare('DELETE FROM videos WHERE id = ?'),
  bulkInsertVideos: db.prepare(`
    INSERT OR IGNORE INTO videos (id, platform, title, author, tag, url, video_url, cover, thumb, external_id)
    VALUES (@id, @platform, @title, @author, @tag, @url, @video_url, @cover, @thumb, @external_id)
  `),

  // Creators
  getAllCreators: db.prepare('SELECT * FROM creators ORDER BY name'),
  getCreatorById: db.prepare('SELECT * FROM creators WHERE id = ?'),
  insertCreator: db.prepare(`
    INSERT INTO creators (id, name, platform, tags, url, avatar)
    VALUES (@id, @name, @platform, @tags, @url, @avatar)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      platform = excluded.platform,
      tags = excluded.tags,
      url = excluded.url,
      avatar = excluded.avatar,
      updated_at = strftime('%s', 'now')
  `),
  deleteCreator: db.prepare('DELETE FROM creators WHERE id = ?'),

  // Grab logs
  insertGrabLog: db.prepare(`
    INSERT INTO grab_logs (source, status, videos_found, videos_added, error)
    VALUES (?, ?, ?, ?, ?)
  `),
  getRecentGrabLogs: db.prepare('SELECT * FROM grab_logs ORDER BY created_at DESC LIMIT 20'),
};

module.exports = { db, stmts };
