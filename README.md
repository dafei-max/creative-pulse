# Creative Pulse · 创意短片灵感站

> 从 omni.xiaohongshu.com 提取并重构的完整项目

## 项目结构

```
creative-pulse/
├── backend/                 # Node.js + Express + SQLite 后端
│   ├── src/
│   │   ├── index.js         # Express 入口
│   │   ├── db.js            # SQLite 数据库
│   │   ├── import-seed.js   # 种子数据导入
│   │   ├── routes/
│   │   │   ├── videos.js    # 视频 CRUD API
│   │   │   ├── creators.js  # 博主 CRUD API
│   │   │   └── grab.js      # 同步抓取 API
│   │   └── grab/
│   │       └── index.js     # 自动抓取脚本
│   └── package.json
├── frontend/                # Vue 3 + Vite 前端
│   ├── src/
│   │   ├── views/
│   │   │   ├── Home.vue     # 前台展示页
│   │   │   └── Admin.vue    # 管理后台
│   │   ├── api/index.js     # API 客户端
│   │   ├── App.vue
│   │   └── main.js
│   └── package.json
└── package.json
```

## 快速开始

```bash
# 1. 安装所有依赖
npm run install:all

# 2. 导入种子数据（从之前提取的包）
npm run import-seed

# 3. 启动开发服务器（前端 + 后端）
npm run dev
```

## 能力说明

### 能力 1：工程化重构
- ✅ Vue 3 + Vite 前端（前台展示 + 管理后台）
- ✅ Node.js + Express + SQLite 后端
- ✅ RESTful API（视频 CRUD、博主管理、同步日志）
- ✅ 前后端分离，支持独立部署

### 能力 2：数据库 API 替代 localStorage
- ✅ SQLite 持久化存储
- ✅ 分页、筛选、搜索 API
- ✅ 批量操作支持
- ✅ 种子数据一键导入

### 能力 3：自动抓取
- ✅ 定时从 YouTube 抓取创意短片
- ✅ 同步日志追踪
- ⚠️ 小红书抓取需要额外鉴权（预留接口）

## API 端点

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/videos | 视频列表（支持分页/筛选/搜索） |
| POST | /api/videos | 创建/更新视频 |
| DELETE | /api/videos/:id | 删除视频 |
| POST | /api/videos/bulk-delete | 批量删除 |
| POST | /api/videos/import | 批量导入 |
| GET | /api/creators | 博主列表 |
| POST | /api/creators | 创建博主 |
| DELETE | /api/creators/:id | 删除博主 |
| POST | /api/grab/sync | 触发同步 |
| GET | /api/grab/status | 同步状态 |
| GET | /api/grab/logs | 同步日志 |
| GET | /api/stats | 统计数据 |
