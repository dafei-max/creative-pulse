<template>
  <div class="home">
    <!-- Header -->
    <header class="header">
      <div class="logo">Creative<span>Pulse</span></div>
      <nav class="nav">
        <button :class="['nav-tab', { active: activeTab === 'all' }]" @click="activeTab = 'all'">全部</button>
        <button :class="['nav-tab', { active: activeTab === 'xhs' }]" @click="activeTab = 'xhs'">小红书</button>
        <button :class="['nav-tab', { active: activeTab === 'youtube' }]" @click="activeTab = 'youtube'">YouTube</button>
      </nav>
      <div class="header-right">
        <router-link to="/admin" class="admin-link">管理后台 →</router-link>
      </div>
    </header>

    <!-- Tags -->
    <div class="tags-bar">
      <button 
        v-for="tag in tags" 
        :key="tag"
        :class="['tag-btn', { active: activeTag === tag }]"
        @click="activeTag = activeTag === tag ? '' : tag"
      >
        {{ tag }}
      </button>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="loading">加载中...</div>

    <!-- Video Grid -->
    <div v-else class="grid">
      <div v-for="video in videos" :key="video.id" class="card" @click="openVideo(video)">
        <div class="card-cover">
          <img :src="video.cover || video.thumb || placeholderImg" :alt="video.title" loading="lazy" @error="onImgError($event)" />
          <div class="card-platform">{{ video.platform === 'xhs' ? '小红书' : 'YouTube' }}</div>
        </div>
        <div class="card-info">
          <div class="card-title">{{ video.title }}</div>
          <div class="card-author">{{ video.author }}</div>
          <div class="card-tag">{{ video.tag }}</div>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="pagination.totalPages > 1" class="pagination">
      <button :disabled="pagination.page <= 1" @click="changePage(pagination.page - 1)">上一页</button>
      <span>{{ pagination.page }} / {{ pagination.totalPages }}</span>
      <button :disabled="pagination.page >= pagination.totalPages" @click="changePage(pagination.page + 1)">下一页</button>
    </div>

    <!-- Footer stats -->
    <div class="footer">
      共 {{ pagination.total }} 个作品 · Creative Pulse © 2026
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { fetchVideos } from '../api/index.js'

const videos = ref([])
const loading = ref(true)
const activeTab = ref('all')
const activeTag = ref('')
const pagination = ref({ page: 1, totalPages: 1, total: 0, limit: 30 })
const tags = ref(['时尚MV', '品牌短片', '广告创意', '创意短片', '导演作品'])
const placeholderImg = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect fill="%23111" width="300" height="400"/><text x="50%" y="50%" fill="%23666" text-anchor="middle" font-size="14">封面加载失败</text></svg>'

async function loadVideos() {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      limit: 30
    }
    if (activeTab.value !== 'all') params.platform = activeTab.value
    if (activeTag.value) params.tag = activeTag.value

    const res = await fetchVideos(params)
    videos.value = res.data || []
    pagination.value = res.pagination || { page: 1, totalPages: 1, total: 0 }
  } catch (e) {
    console.error('Failed to load videos:', e)
  } finally {
    loading.value = false
  }
}

function changePage(page) {
  pagination.value.page = page
  loadVideos()
}

function openVideo(video) {
  if (video.url) window.open(video.url, '_blank')
}

function onImgError(e) {
  e.target.src = placeholderImg
}

watch([activeTab, activeTag], () => {
  pagination.value.page = 1
  loadVideos()
})

onMounted(loadVideos)
</script>

<style scoped>
.header {
  position: sticky; top: 0; z-index: 50;
  background: #0a0a0a; border-bottom: 1px solid #222;
  padding: 0 24px; display: flex; align-items: center; gap: 24px; height: 56px;
}
.logo { font-size: 0.85rem; font-weight: 900; letter-spacing: 0.12em; text-transform: uppercase; }
.logo span { color: #888; }
.nav { display: flex; gap: 4px; }
.nav-tab {
  background: none; border: none; color: #888; padding: 6px 14px; font-size: 0.82rem;
  cursor: pointer; border-radius: 6px; transition: all 0.2s;
}
.nav-tab:hover { color: #fff; background: #1a1a1a; }
.nav-tab.active { color: #fff; background: #222; font-weight: 600; }
.header-right { margin-left: auto; }
.admin-link { font-size: 0.78rem; color: #666; padding: 4px 10px; border: 1px solid #333; border-radius: 6px; }
.admin-link:hover { color: #fff; border-color: #555; }

.tags-bar {
  display: flex; gap: 6px; padding: 12px 24px; overflow-x: auto;
  border-bottom: 1px solid #181818;
}
.tag-btn {
  background: #141414; border: 1px solid #222; color: #888; padding: 4px 12px;
  font-size: 0.75rem; border-radius: 20px; cursor: pointer; white-space: nowrap;
}
.tag-btn:hover { color: #fff; border-color: #444; }
.tag-btn.active { color: #fff; background: #222; border-color: #555; }

.loading { text-align: center; padding: 60px; color: #666; font-size: 0.9rem; }

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px; padding: 20px 24px;
}
.card { cursor: pointer; border-radius: 12px; overflow: hidden; background: #111; transition: transform 0.2s; }
.card:hover { transform: translateY(-2px); }
.card-cover { position: relative; aspect-ratio: 9/16; overflow: hidden; background: #0a0a0a; }
.card-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.card-platform {
  position: absolute; top: 8px; right: 8px; background: rgba(0,0,0,0.7);
  color: #fff; font-size: 0.65rem; padding: 2px 6px; border-radius: 4px;
}
.card-info { padding: 10px; }
.card-title { font-size: 0.82rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-bottom: 4px; }
.card-author { font-size: 0.72rem; color: #666; margin-bottom: 6px; }
.card-tag {
  display: inline-block; font-size: 0.65rem; color: #60a5fa;
  background: rgba(59,130,246,0.15); padding: 1px 6px; border-radius: 4px;
}

.pagination {
  display: flex; align-items: center; justify-content: center; gap: 16px;
  padding: 24px; color: #666; font-size: 0.82rem;
}
.pagination button {
  background: #1a1a1a; border: 1px solid #333; color: #fff; padding: 6px 14px;
  border-radius: 6px; cursor: pointer; font-size: 0.78rem;
}
.pagination button:disabled { opacity: 0.3; cursor: default; }
.pagination button:hover:not(:disabled) { border-color: #555; }

.footer { text-align: center; padding: 32px; color: #444; font-size: 0.75rem; border-top: 1px solid #181818; }
</style>
