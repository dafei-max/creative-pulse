/**
 * Import seed data from extracted JSON into SQLite database
 * 
 * Usage:
 *   node src/import-seed.js                      # Import from default path
 *   node src/import-seed.js /path/to/data.json   # Import from custom path
 */

const { stmts, db } = require('./db');
const path = require('path');
const fs = require('fs');

const DATA_PATH = process.argv[2] || path.join(__dirname, '..', '..', '..', 'tmp', 'creative-pulse-site', 'data', 'creative-pulse-admin-data.json');

console.log(`Importing seed data from: ${DATA_PATH}`);

if (!fs.existsSync(DATA_PATH)) {
  console.error(`File not found: ${DATA_PATH}`);
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));

// Import videos
const videos = data.videos || [];
console.log(`Found ${videos.length} videos to import`);

const importTx = db.transaction((videos) => {
  let added = 0;
  let updated = 0;
  let skipped = 0;
  
  for (const v of videos) {
    const existing = stmts.getVideoById.get(v.id);
    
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
    
    if (existing) {
      updated++;
    } else {
      added++;
    }
  }
  
  return { added, updated, skipped };
});

const { added, updated } = importTx(videos);

// Also import creators if available
if (data.creators) {
  console.log(`Importing ${data.creators.length} creators...`);
  for (const c of data.creators) {
    stmts.insertCreator.run({
      id: c.id || `creator_${Date.now()}`,
      name: c.name || '',
      platform: c.platform || 'xhs',
      tags: Array.isArray(c.tags) ? JSON.stringify(c.tags) : (c.tags || '[]'),
      url: c.url || '',
      avatar: c.avatar || ''
    });
  }
}

console.log(`\n✅ Import complete: ${added} new, ${updated} updated`);

// Show stats
const stats = {
  total: db.prepare('SELECT COUNT(*) as count FROM videos').get().count,
  xhs: db.prepare("SELECT COUNT(*) as count FROM videos WHERE platform = 'xhs'").get().count,
  youtube: db.prepare("SELECT COUNT(*) as count FROM videos WHERE platform = 'youtube'").get().count,
  tags: db.prepare('SELECT tag, COUNT(*) as count FROM videos GROUP BY tag ORDER BY count DESC').all()
};

console.log('\nDatabase stats:');
console.log(`  Total videos: ${stats.total}`);
console.log(`  XHS: ${stats.xhs}`);
console.log(`  YouTube: ${stats.youtube}`);
console.log('  Tags:');
stats.tags.forEach(t => console.log(`    ${t.tag}: ${t.count}`));
