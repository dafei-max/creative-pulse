/**
 * Grab Server - Auto-scrape creative videos from external platforms
 * 
 * Usage:
 *   node src/grab/index.js          # Run full grab
 *   node src/grab/index.js --dry    # Dry run, show what would be added
 */

const { stmts, db } = require('../db');
const path = require('path');
const fs = require('fs');

const GRAB_SERVER_PORT = parseInt(process.env.GRAB_PORT) || 18801;

// ═══════════════════════════════════════════
// YouTube Grabber
// ═══════════════════════════════════════════

async function grabYouTube() {
  console.log('[YouTube] Searching for creative short films...');
  
  const queries = [
    { q: 'fashion MV creative short film', tag: '时尚短片' },
    { q: 'brand commercial creative', tag: '广告创意' },
    { q: 'creative short film director', tag: '导演作品' },
    { q: 'K-pop music video creative', tag: 'K-pop' },
    { q: 'creative Reels visual', tag: '创意Reels' },
    { q: 'documentary creative storytelling', tag: '纪录人文' },
  ];

  const videos = [];
  
  for (const { q, tag } of queries) {
    try {
      // Search YouTube via RSS/HTML
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIQAQ%253D%253D`;
      
      const response = await fetch(searchUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      const html = await response.text();
      
      // Extract video IDs from initial data
      const match = html.match(/"initialData":"(.*?)","metadata"/s);
      if (!match) continue;
      
      // Find video IDs pattern
      const videoIds = [...html.matchAll(/\/watch\?v=([a-zA-Z0-9_-]{11})/g)]
        .map(m => m[1])
        .filter((v, i, a) => a.indexOf(v) === i)
        .slice(0, 5);
      
      for (const videoId of videoIds) {
        videos.push({
          id: `youtube_${videoId}`,
          platform: 'youtube',
          title: q, // Would need to fetch actual title
          author: 'YouTube',
          tag,
          url: `https://www.youtube.com/watch?v=${videoId}`,
          videoUrl: '',
          cover: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
          thumb: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
          externalId: videoId
        });
      }
    } catch (err) {
      console.error(`[YouTube] Error searching "${q}":`, err.message);
    }
  }
  
  return videos;
}

// ═══════════════════════════════════════════
// Xiaohongshu Grabber
// ═══════════════════════════════════════════

async function grabXiaohongshu() {
  console.log('[XHS] Searching for creative videos...');
  
  const keywords = ['创意短片', '时尚MV', '品牌短片', '广告创意', '导演作品'];
  const videos = [];
  
  for (const keyword of keywords) {
    try {
      // Note: XHS requires authentication and anti-scraping measures
      // This is a placeholder - in production, you'd use the XHS API with proper auth
      console.log(`[XHS] Search "${keyword}" - requires authenticated API access`);
    } catch (err) {
      console.error(`[XHS] Error searching "${keyword}":`, err.message);
    }
  }
  
  return videos;
}

// ═══════════════════════════════════════════
// Main Grab Function
// ═══════════════════════════════════════════

async function runGrab(dryRun = false) {
  console.log('=== Creative Pulse Grab Run ===');
  console.log(`Time: ${new Date().toISOString()}`);
  console.log(`Dry run: ${dryRun}\n`);
  
  const allVideos = [];
  
  // Grab from YouTube
  const ytVideos = await grabYouTube();
  allVideos.push(...ytVideos);
  console.log(`[YouTube] Found ${ytVideos.length} videos`);
  
  // Grab from Xiaohongshu
  const xhsVideos = await grabXiaohongshu();
  allVideos.push(...xhsVideos);
  console.log(`[XHS] Found ${xhsVideos.length} videos`);
  
  console.log(`\nTotal found: ${allVideos.length} videos`);
  
  if (dryRun) {
    console.log('\n=== DRY RUN - would add these videos ===');
    allVideos.forEach(v => console.log(`  [${v.platform}] ${v.title} by ${v.author} (${v.tag})`));
    return { added: 0, skipped: 0, total: allVideos.length };
  }
  
  // Import to database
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
        id: v.id,
        platform: v.platform,
        title: v.title,
        author: v.author,
        tag: v.tag,
        url: v.url,
        video_url: v.videoUrl || '',
        cover: v.cover || '',
        thumb: v.thumb || '',
        external_id: v.externalId || ''
      });
      added++;
    }
    return { added, skipped };
  });
  
  const { added, skipped } = importTx(allVideos);
  
  // Log
  stmts.insertGrabLog.run('auto-grab', 'success', allVideos.length, added, null);
  
  console.log(`\nResult: ${added} new, ${skipped} existing, ${allVideos.length} total`);
  return { added, skipped, total: allVideos.length };
}

// ═══════════════════════════════════════════
// HTTP Server (grab server mode)
// ═══════════════════════════════════════════

function startGrabServer() {
  const http = require('http');
  
  const server = http.createServer(async (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    
    if (req.url === '/videos' && req.method === 'GET') {
      // Return all videos from database
      const videos = stmts.getAllVideos.all();
      res.end(JSON.stringify({ videos, count: videos.length }));
    } else if (req.url === '/grab' && req.method === 'POST') {
      // Trigger grab
      try {
        const result = await runGrab();
        res.end(JSON.stringify(result));
      } catch (err) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: err.message }));
      }
    } else if (req.url === '/status' && req.method === 'GET') {
      const stats = {
        total: stmts.getAllVideos.all().length,
        lastGrab: stmts.getRecentGrabLogs.get()
      };
      res.end(JSON.stringify(stats));
    } else {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'Not found' }));
    }
  });
  
  server.listen(GRAB_SERVER_PORT, () => {
    console.log(`Grab server running on http://0.0.0.0:${GRAB_SERVER_PORT}`);
    console.log('Endpoints:');
    console.log(`  GET  /videos  - List all videos`);
    console.log(`  POST /grab    - Trigger grab`);
    console.log(`  GET  /status  - Server status`);
  });
}

// ═══════════════════════════════════════════
// CLI Entry Point
// ═══════════════════════════════════════════

const args = process.argv.slice(2);

if (args.includes('--server')) {
  startGrabServer();
} else if (args.includes('--dry')) {
  runGrab(true).then(() => process.exit(0));
} else {
  runGrab(false).then(() => process.exit(0));
}
