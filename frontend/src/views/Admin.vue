<template>
  <div class="admin">
    <!-- Header -->
    <header class="admin-header">
      <div class="admin-logo">
        <router-link to="/" class="back-link">← Creative Pulse</router-link>
        <span class="admin-title">视频管理后台</span>
      </div>
      <div class="admin-actions">
        <button class="btn btn-sync" :disabled="syncing" @click="handleSync">
          {{ syncing ? '同步中...' : '🔄 同步抓取' }}
        </button>
        <button class="btn btn-primary" @click="showAddModal = true">+ 添加视频</button>
      </div>
    </header>

    <!-- Tabs -->
    <div class="admin-tabs">
      <button :class="['tab', { active: activeTab === 'videos' }]" @click="activeTab = 'videos'">视频管理</button>
      <button :class="['tab', { active: activeTab === 'creators' }]" @click="activeTab = 'creators'">博主管理</button>
      <button :class="['tab', { active: activeTab === 'logs' }]" @click="activeTab = 'logs'; loadLogs()">同步日志</button>
    </div>

    <!-- Stats Bar -->
    <div class="stats-bar">
      <span>总计: <strong>{{ stats.total || 0 }}</strong></span>
      <span>小红书: <strong>{{ stats.xhs || 0 }}</strong></span>
      <span>YouTube: <strong>{{ stats.youtube || 0 }}</strong></span>
      <span>博主: <strong>{{ stats.creators || 0 }}</strong></span>
    </div>

    <!-- Filter Bar -->
    <div class="filter-bar">
      <select v-model="filterPlatform" class="filter-select">
        <option value="all">全部平台</option>
        <option value="xhs">小红书</option>
        <option value="youtube">YouTube</option>
      </select>
      <select v-model="filterTag" class="filter-select">
        <option value="all">全部分类</option>
        <option v-for="tag in allTags" :key="tag" :value="tag">{{ tag }}</option>
      </select>
      <input v-model="filterSearch" class="filter-input" placeholder="搜索标题或作者..." @input="debounceSearch" />
      <button v-if="selectedIds.length > 0" class="btn btn-danger" @click="handleBulkDelete">
        删除选中 ({{ selectedIds.length }})
      </button>
    </div>

    <!-- Videos Tab -->
    <div v-if="activeTab === 'videos'">
      <table class="data-table">
        <thead>
          <tr>
            <th><input type="checkbox" :checked="selectAll" @change="toggleSelectAll" /></th>
            <th>封面</th>
            <th>标题</th>
            <th>作者</th>
            <th>分类</th>
            <th>平台</th>
            <th>添加时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="video in videos" :key="video.id">
            <td><input type="checkbox" :value="video.id" v-model="selectedIds" /></td>
            <td><img class="thumb" :src="video.cover || video.thumb || placeholderImg" @error="onImgError" /></td>
            <td class="title-cell">
              <a :href="video.url" target="_blank" class="title-link">{{ video.title }}</a>
            </td>
            <td>{{ video.author }}</td>
            <td><span class="tag-badge">{{ video.tag }}</span></td>
            <td><span :class="['platform-badge', video.platform]">{{ video.platform === 'xhs' ? '小红书' : 'YouTube' }}</span></td>
            <td>{{ formatDate(video.created_at) }}</td>
            <td><button class="btn-sm btn-delete" @click="handleDelete(video.id)">删除</button></td>
          </tr>
        </tbody>
      </table>
      <div class="pagination">
        <button :disabled="pagination.page <= 1" @click="changePage(pagination.page - 1)">上一页</button>
        <span>{{ pagination.page }} / {{ pagination.totalPages }}</span>
        <button :disabled="pagination.page >= pagination.totalPages" @click="changePage(pagination.page + 1)">下一页</button>
      </div>
    </div>

    <!-- Creators Tab -->
    <div v-if="activeTab === 'creators'">
      <div class="creators-header">
        <button class="btn btn-primary" @click="showAddCreator = true">+ 添加博主</button>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>头像</th>
            <th>名称</th>
            <th>平台</th>
            <th>标签</th>
            <th>链接</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="creator in creators" :key="creator.id">
            <td><img class="avatar" :src="creator.avatar || placeholderAvatar" /></td>
            <td><strong>{{ creator.name }}</strong></td>
            <td><span :class="['platform-badge', creator.platform]">{{ creator.platform === 'xhs' ? '小红书' : 'YouTube' }}</span></td>
            <td>
              <span v-for="tag in parseTags(creator.tags)" :key="tag" class="tag-badge">{{ tag }}</span>
            </td>
            <td><a :href="creator.url" target="_blank" class="title-link">{{ truncate(creator.url, 40) }}</a></td>
            <td><button class="btn-sm btn-delete" @click="handleDeleteCreator(creator.id)">删除</button></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Logs Tab -->
    <div v-if="activeTab === 'logs'">
      <table class="data-table">
        <thead>
          <tr>
            <th>时间</th>
            <th>来源</th>
            <th>状态</th>
            <th>发现</th>
            <th>新增</th>
            <th>错误</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="log in logs" :key="log.id">
            <td>{{ formatDate(log.created_at) }}</td>
            <td>{{ log.source }}</td>
            <td><span :class="['status-badge', log.status]">{{ log.status === 'success' ? '✅ 成功' : '❌ 失败' }}</span></td>
            <td>{{ log.videos_found }}</td>
            <td>{{ log.videos_added }}</td>
            <td class="error-cell">{{ log.error || '-' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Add Video Modal -->
    <div v-if="showAddModal" class="modal-overlay" @click.self="showAddModal = false">
      <div class="modal">
        <h3>添加视频</h3>
        <div class="form-group">
          <label>视频 URL *</label>
          <input v-model="newVideo.url" placeholder="粘贴小红书或 YouTube 链接" @input="autoDetectPlatform" />
        </div>
        <div class="form-group">
          <label>平台</label>
          <select v-model="newVideo.platform">
            <option value="xhs">小红书</option>
            <option value="youtube">YouTube</option>
          </select>
        </div>
        <div class="form-group">
          <label>标题 *</label>
          <input v-model="newVideo.title" placeholder="视频标题" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>作者</label>
            <input v-model="newVideo.author" placeholder="作者名" />
          </div>
          <div class="form-group">
            <label>分类</label>
            <select v-model="newVideo.tag">
              <option value="时尚MV">时尚MV</option>
              <option value="品牌短片">品牌短片</option>
              <option value="广告创意">广告创意</option>
              <option value="创意短片">创意短片</option>
              <option value="导演作品">导演作品</option>
              <option value="K-pop">K-pop</option>
              <option value="时尚短片">时尚短片</option>
              <option value="纪录人文">纪录人文</option>
              <option value="创意Reels">创意Reels</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>封面 URL</label>
          <input v-model="newVideo.cover" placeholder="封面图片链接" />
        </div>
        <div class="modal-actions">
          <button class="btn" @click="showAddModal = false">取消</button>
          <button class="btn btn-primary" @click="handleAddVideo">保存</button>
        </div>
      </div>
    </div>

    <!-- Add Creator Modal -->
    <div v-if="showAddCreator" class="modal-overlay" @click.self="showAddCreator = false">
      <div class="modal">
        <h3>添加博主</h3>
        <div class="form-group">
          <label>博主主页 URL *</label>
          <input v-model="newCreator.url" placeholder="粘贴小红书或 YouTube 主页链接" @input="autoDetectCreatorPlatform" />
        </div>
        <div class="form-group">
          <label>名称 *</label>
          <input v-model="newCreator.name" placeholder="博主名称" />
        </div>
        <div class="form-group">
          <label>平台</label>
          <select v-model="newCreator.platform">
            <option value="xhs">小红书</option>
            <option value="youtube">YouTube</option>
          </select>
        </div>
        <div class="form-group">
          <label>标签（逗号分隔）</label>
          <input v-model="newCreator.tagsInput" placeholder="时尚, 摄影, 短片" />
        </div>
        <div class="modal-actions">
          <button class="btn" @click="showAddCreator = false">取消</button>
          <button class="btn btn-primary" @click="handleAddCreator">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed, onMounted } from 'vue'
import {
  fetchVideos, deleteVideo, bulkDeleteVideos, createVideo,
  fetchCreators, createCreator, deleteCreator,
  grabSync, grabLogs, fetchStats
} from '../api/index.js'

const activeTab = ref('videos')
const videos = ref([])
const creators = ref([])
const logs = ref([])
const stats = ref({})
const loading = ref(false)
const syncing = ref(false)
const selectedIds = ref([])
const showAddModal = ref(false)
const showAddCreator = ref(false)

const filterPlatform = ref('all')
const filterTag = ref('all')
const filterSearch = ref('')
const pagination = ref({ page: 1, totalPages: 1, total: 0, limit: 30 })

const newVideo = ref({ platform: 'xhs', title: '', author: '', tag: '时尚MV', url: '', cover: '' })
const newCreator = ref({ name: '', platform: 'xhs', url: '', tagsInput: '' })

const allTags = ['时尚MV', '品牌短片', '广告创意', '创意短片', '导演作品', 'K-pop', '时尚短片', '纪录人文', '创意Reels']
const placeholderImg = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80"><rect fill="%23111" width="60" height="80"/></svg>'
const placeholderAvatar = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle fill="%23222" cx="20" cy="20" r="20"/></svg>'

const selectAll = computed(() => selectedIds.value.length === videos.value.length && videos.value.length > 0)

let searchTimer = null
function debounceSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { pagination.value.page = 1; loadVideos() }, 300)
}

function toggleSelectAll() {
  selectedIds.value = selectAll.value ? [] : videos.value.map(v => v.id)
}

async function loadVideos() {
  loading.value = true
  try {
    const params = { page: pagination.value.page, limit: 30 }
    if (filterPlatform.value !== 'all') params.platform = filterPlatform.value
    if (filterTag.value !== 'all') params.tag = filterTag.value
    if (filterSearch.value) params.search = filterSearch.value

    const res = await fetchVideos(params)
    videos.value = res.data || []
    pagination.value = res.pagination || { page: 1, totalPages: 1, total: 0 }
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

async function loadCreators() {
  try {
    const res = await fetchCreators()
    creators.value = res.data || []
  } catch (e) {
    console.error(e)
  }
}

async function loadLogs() {
  try {
    const res = await grabLogs()
    logs.value = res.data || []
  } catch (e) {
    console.error(e)
  }
}

async function loadStats() {
  try {
    stats.value = await fetchStats()
  } catch (e) {
    console.error(e)
  }
}

function changePage(page) {
  pagination.value.page = page
  loadVideos()
}

async function handleDelete(id) {
  if (!confirm('确认删除？')) return
  await deleteVideo(id)
  loadVideos()
  loadStats()
}

async function handleBulkDelete() {
  if (!confirm(`确认删除 ${selectedIds.value.length} 个视频？`)) return
  await bulkDeleteVideos(selectedIds.value)
  selectedIds.value = []
  loadVideos()
  loadStats()
}

async function handleSync() {
  syncing.value = true
  try {
    const res = await grabSync()
    alert(`同步完成: 新增 ${res.added}, 已存在 ${res.skipped}`)
    loadVideos()
    loadStats()
    loadLogs()
  } catch (e) {
    alert('同步失败: ' + (e.message || '未知错误'))
  } finally {
    syncing.value = false
  }
}

async function handleAddVideo() {
  if (!newVideo.value.title) { alert('请输入标题'); return }
  await createVideo(newVideo.value)
  showAddModal.value = false
  newVideo.value = { platform: 'xhs', title: '', author: '', tag: '时尚MV', url: '', cover: '' }
  loadVideos()
  loadStats()
}

async function handleAddCreator() {
  if (!newCreator.value.name) { alert('请输入名称'); return }
  const tags = newCreator.value.tagsInput.split(',').map(t => t.trim()).filter(Boolean)
  await createCreator({ ...newCreator.value, tags })
  showAddCreator.value = false
  newCreator.value = { name: '', platform: 'xhs', url: '', tagsInput: '' }
  loadCreators()
  loadStats()
}

async function handleDeleteCreator(id) {
  if (!confirm('确认删除该博主？')) return
  await deleteCreator(id)
  loadCreators()
  loadStats()
}

function autoDetectPlatform() {
  const url = newVideo.value.url
  if (url.includes('xiaohongshu.com') || url.includes('xhslink.com')) newVideo.value.platform = 'xhs'
  else if (url.includes('youtube.com') || url.includes('youtu.be')) newVideo.value.platform = 'youtube'
}

function autoDetectCreatorPlatform() {
  const url = newCreator.value.url
  if (url.includes('xiaohongshu.com') || url.includes('xhslink.com')) newCreator.value.platform = 'xhs'
  else if (url.includes('youtube.com') || url.includes('youtu.be')) newCreator.value.platform = 'youtube'
}

function parseTags(tags) {
  try { return typeof tags === 'string' ? JSON.parse(tags) : tags || [] } catch { return [] }
}

function formatDate(ts) {
  if (!ts) return '-'
  return new Date(ts * 1000).toLocaleString('zh-CN')
}

function truncate(str, len) {
  return str && str.length > len ? str.slice(0, len) + '...' : str || ''
}

function onImgError(e) { e.target.src = placeholderImg }

watch([filterPlatform, filterTag], () => { pagination.value.page = 1; loadVideos() })
watch(activeTab, (tab) => {
  if (tab === 'videos') loadVideos()
  else if (tab === 'creators') loadCreators()
  else if (tab === 'logs') loadLogs()
})

onMounted(() => {
  loadVideos()
  loadStats()
})
</script>

<style scoped>
.admin { min-height: 100vh; background: #fff; color: #0a0a0a; }
.admin-header {
  position: sticky; top: 0; z-index: 50;
  background: #fff; border-bottom: 1px solid #e8e8e8;
  padding: 0 24px; display: flex; align-items: center; height: 56px; gap: 16px;
}
.admin-logo { display: flex; align-items: center; gap: 12px; }
.back-link { color: #666; font-size: 0.85rem; }
.back-link:hover { color: #000; }
.admin-title { font-weight: 700; font-size: 0.95rem; }
.admin-actions { margin-left: auto; display: flex; gap: 8px; }

.admin-tabs { display: flex; gap: 0; border-bottom: 1px solid #e8e8e8; padding: 0 24px; }
.tab {
  background: none; border: none; padding: 12px 20px; color: #999; font-size: 0.85rem;
  cursor: pointer; border-bottom: 2px solid transparent; transition: all 0.2s;
}
.tab:hover { color: #0a0a0a; }
.tab.active { color: #0a0a0a; border-bottom-color: #0a0a0a; font-weight: 600; }

.stats-bar {
  display: flex; gap: 24px; padding: 12px 24px; background: #f8f8f8;
  font-size: 0.82rem; color: #666; border-bottom: 1px solid #e8e8e8;
}
.stats-bar strong { color: #0a0a0a; }

.filter-bar {
  display: flex; gap: 8px; padding: 12px 24px; align-items: center;
  border-bottom: 1px solid #e8e8e8; background: #fafafa;
}
.filter-select {
  padding: 6px 12px; border: 1px solid #ddd; border-radius: 6px; font-size: 0.82rem; background: #fff;
}
.filter-input {
  flex: 1; padding: 6px 12px; border: 1px solid #ddd; border-radius: 6px; font-size: 0.82rem;
}

.data-table { width: 100%; border-collapse: collapse; }
.data-table th {
  position: sticky; top: 56px; background: #f8f8f8; font-size: 0.75rem;
  color: #999; text-align: left; padding: 8px 12px; border-bottom: 1px solid #e8e8e8;
  font-weight: 500; text-transform: uppercase; letter-spacing: 0.05em;
}
.data-table td {
  padding: 8px 12px; border-bottom: 1px solid #f0f0f0; font-size: 0.82rem; vertical-align: middle;
}
.data-table tr:hover td { background: #fafafa; }

.thumb { width: 40px; height: 56px; object-fit: cover; border-radius: 4px; background: #eee; }
.avatar { width: 36px; height: 36px; border-radius: 50%; background: #eee; }
.title-cell { max-width: 300px; }
.title-link { color: #3b82f6; font-size: 0.82rem; word-break: break-all; }
.title-link:hover { text-decoration: underline; }
.tag-badge {
  display: inline-block; font-size: 0.7rem; color: #3b82f6; background: #eff6ff;
  padding: 2px 6px; border-radius: 4px; margin-right: 2px;
}
.platform-badge {
  display: inline-block; font-size: 0.7rem; padding: 2px 6px; border-radius: 4px;
}
.platform-badge.xhs { color: #ff2442; background: #fff0f0; }
.platform-badge.youtube { color: #ff0000; background: #fff5f5; }
.status-badge { font-size: 0.75rem; }
.status-badge.success { color: #10b981; }
.status-badge.error { color: #ef4444; }
.error-cell { color: #ef4444; font-size: 0.78rem; max-width: 200px; word-break: break-all; }

.pagination {
  display: flex; align-items: center; justify-content: center; gap: 16px;
  padding: 20px; color: #666; font-size: 0.82rem;
}
.pagination button {
  background: #fff; border: 1px solid #ddd; padding: 6px 14px; border-radius: 6px;
  cursor: pointer; font-size: 0.78rem;
}
.pagination button:disabled { opacity: 0.3; cursor: default; }

.btn {
  padding: 6px 16px; border: 1px solid #ddd; border-radius: 6px; font-size: 0.82rem;
  cursor: pointer; background: #fff; color: #0a0a0a; transition: all 0.2s;
}
.btn:hover { border-color: #999; }
.btn-primary { background: #0a0a0a; color: #fff; border-color: #0a0a0a; }
.btn-primary:hover { background: #333; }
.btn-sync { color: #3b82f6; border-color: #3b82f6; }
.btn-sync:disabled { opacity: 0.5; cursor: default; }
.btn-danger { background: #fef2f2; color: #ef4444; border-color: #fecaca; }
.btn-danger:hover { background: #fee2e2; }
.btn-sm { padding: 3px 10px; font-size: 0.75rem; }
.btn-delete { color: #ef4444; border-color: #fecaca; background: #fff; }

.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 100;
  display: flex; align-items: center; justify-content: center;
}
.modal {
  background: #fff; border-radius: 12px; padding: 24px; width: 480px; max-width: 90vw;
  box-shadow: 0 20px 60px rgba(0,0,0,0.3);
}
.modal h3 { margin-bottom: 16px; font-size: 1.1rem; }
.form-group { margin-bottom: 12px; }
.form-group label { display: block; font-size: 0.82rem; color: #666; margin-bottom: 4px; font-weight: 500; }
.form-group input, .form-group select {
  width: 100%; padding: 8px 12px; border: 1px solid #ddd; border-radius: 6px; font-size: 0.85rem;
}
.form-row { display: flex; gap: 12px; }
.form-row .form-group { flex: 1; }
.modal-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 16px; }

.creators-header { padding: 12px 24px; border-bottom: 1px solid #e8e8e8; }
</style>
