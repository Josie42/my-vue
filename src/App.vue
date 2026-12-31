<script setup>
import { computed, reactive, ref } from 'vue'
import { useMusicStore } from './stores/music'

const music = useMusicStore()

const showEditor = ref(false)
const editingId = ref(null)
const confirmState = ref(null)
const hoverRating = ref(0)
const hoverRowId = ref(0)
const viewMode = ref('list')

const form = reactive({
  title: '',
  artist: '',
  album: '',
  duration: '',
  favorite: false,
  rating: 0,
})

const formError = ref('')

const totalDuration = computed(() => {
  const seconds = music.songs.reduce((sum, song) => {
    const [m, s] = String(song.duration).split(':').map(Number)
    return sum + (Number(m) || 0) * 60 + (Number(s) || 0)
  }, 0)
  const minutes = Math.floor(seconds / 60)
  return `${minutes} 分钟`
})

const coverColors = [
  ['#7c3aed', '#ec4899'],
  ['#0ea5e9', '#6366f1'],
  ['#f97316', '#ef4444'],
  ['#14b8a6', '#22c55e'],
  ['#eab308', '#f97316'],
  ['#8b5cf6', '#3b82f6'],
]

function coverStyle(id) {
  const [from, to] = coverColors[(id - 1) % coverColors.length]
  return { background: `linear-gradient(135deg, ${from}, ${to})` }
}

function openAdd() {
  editingId.value = null
  Object.assign(form, { title: '', artist: '', album: '', duration: '04:00', favorite: false, rating: 0 })
  formError.value = ''
  showEditor.value = true
}

function openEdit(song) {
  editingId.value = song.id
  Object.assign(form, {
    title: song.title,
    artist: song.artist,
    album: song.album,
    duration: song.duration,
    favorite: song.favorite,
    rating: song.rating,
  })
  formError.value = ''
  showEditor.value = true
}

function saveForm() {
  if (!form.title.trim() || !form.artist.trim()) {
    formError.value = '歌名和歌手不能为空'
    return
  }
  if (editingId.value === null) {
    music.addSong({ ...form })
  } else {
    music.updateSong(editingId.value, { ...form })
  }
  showEditor.value = false
}

function askDelete(title, action) {
  confirmState.value = { title, action }
}

function runConfirm() {
  confirmState.value?.action()
  confirmState.value = null
}

function requestBatchDelete() {
  if (music.selectedIds.length === 0) return
  askDelete(`确定要删除选中的 ${music.selectedIds.length} 首歌曲吗？`, () => music.removeSelected())
}

function requestReset() {
  askDelete('确定要恢复默认示例歌单吗？当前数据将被覆盖。', () => music.resetToDefault())
}
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
        </div>
        <div>
          <h1>音悦歌单</h1>
          <p>Personal Music Playlist</p>
        </div>
      </div>

      <nav class="nav">
        <button
          type="button"
          class="nav-item"
          :class="{ active: !music.onlyFavorite }"
          @click="music.onlyFavorite = false"
        >
          <span class="nav-icon">🎵</span>
          <span>全部歌曲</span>
          <span class="nav-count">{{ music.totalCount }}</span>
        </button>
        <button
          type="button"
          class="nav-item"
          :class="{ active: music.onlyFavorite }"
          @click="music.onlyFavorite = true"
        >
          <span class="nav-icon">❤️</span>
          <span>我的收藏</span>
          <span class="nav-count">{{ music.favoriteCount }}</span>
        </button>
      </nav>

      <div class="stats">
        <p class="stats-title">歌单概览</p>
        <div class="stat-row"><span>歌曲总数</span><strong>{{ music.totalCount }}</strong></div>
        <div class="stat-row"><span>已收藏</span><strong>{{ music.favoriteCount }}</strong></div>
        <div class="stat-row"><span>总时长</span><strong>{{ totalDuration }}</strong></div>
      </div>

      <button type="button" class="reset-btn" @click="requestReset">恢复默认歌单</button>
      <p class="storage-tip">数据由 Pinia 管理并自动保存到浏览器缓存</p>
    </aside>

    <main class="main">
      <header class="topbar">
        <div>
          <p class="eyebrow">MY MUSIC LIBRARY</p>
          <h2>{{ music.onlyFavorite ? '我的收藏' : '全部歌曲' }}</h2>
        </div>
        <div class="topbar-actions">
          <div class="view-switch" role="group" aria-label="展示方式">
            <button
              type="button"
              :class="{ active: viewMode === 'list' }"
              @click="viewMode = 'list'"
            >
              列表
            </button>
            <button
              type="button"
              :class="{ active: viewMode === 'card' }"
              @click="viewMode = 'card'"
            >
              卡片
            </button>
          </div>
          <label class="search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              v-model="music.keyword"
              type="text"
              placeholder="搜索歌名、歌手或专辑"
              aria-label="搜索歌曲"
            />
          </label>
          <button type="button" class="primary-btn" @click="openAdd">
            <span>＋</span> 添加歌曲
          </button>
        </div>
      </header>

      <section class="panel">
        <div class="toolbar">
          <label class="select-all">
            <input
              type="checkbox"
              :checked="music.allFilteredSelected"
              :disabled="music.filteredSongs.length === 0"
              @change="music.toggleSelectAllFiltered()"
            />
            <span>全选当前列表</span>
          </label>
          <div class="toolbar-right">
            <span v-if="music.selectedIds.length" class="selected-tip">
              已选 {{ music.selectedIds.length }} 首
            </span>
            <button
              type="button"
              class="danger-btn"
              :disabled="music.selectedIds.length === 0"
              @click="requestBatchDelete"
            >
              批量删除
            </button>
          </div>
        </div>

        <template v-if="viewMode === 'list'">
          <div class="song-head">
            <span></span>
            <span>歌曲</span>
            <span>歌手</span>
            <span>专辑</span>
            <span>评分</span>
            <span>时长</span>
            <span class="center">收藏</span>
            <span class="center">操作</span>
          </div>

          <div v-if="music.filteredSongs.length" class="song-list">
            <div
              v-for="song in music.filteredSongs"
              :key="song.id"
              class="song-row"
              :class="{ selected: music.selectedIds.includes(song.id) }"
            >
              <input
                type="checkbox"
                :checked="music.selectedIds.includes(song.id)"
                :aria-label="`选择${song.title}`"
                @change="music.toggleSelected(song.id)"
              />
              <div class="song-main">
                <div class="cover" :style="coverStyle(song.id)">{{ song.title.slice(0, 1) }}</div>
                <div class="song-title-wrap">
                  <strong>{{ song.title }}</strong>
                  <small>{{ song.favorite ? '已收藏' : '未收藏' }}</small>
                </div>
              </div>
              <span class="cell">{{ song.artist }}</span>
              <span class="cell">{{ song.album }}</span>
              <div class="stars" @mouseleave="hoverRowId = 0">
                <button
                  v-for="n in 5"
                  :key="n"
                  type="button"
                  class="star"
                  :class="{ on: n <= (hoverRowId === song.id ? hoverRating : song.rating) }"
                  :aria-label="`${song.title}评分${n}星`"
                  @mouseenter="hoverRowId = song.id; hoverRating = n"
                  @click="music.setRating(song.id, n)"
                >
                  ★
                </button>
              </div>
              <span class="cell duration">{{ song.duration }}</span>
              <div class="center">
                <button
                  type="button"
                  class="heart-btn"
                  :class="{ favorited: song.favorite }"
                  :aria-label="`切换${song.title}收藏状态`"
                  @click="music.toggleFavorite(song.id)"
                >
                  {{ song.favorite ? '♥' : '♡' }}
                </button>
              </div>
              <div class="center actions">
                <button type="button" class="text-btn" @click="openEdit(song)">编辑</button>
                <button
                  type="button"
                  class="text-btn delete"
                  @click="askDelete(`确定删除《${song.title}》吗？`, () => music.removeSong(song.id))"
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        </template>

        <div v-else-if="music.filteredSongs.length" class="card-grid">
          <article
            v-for="song in music.filteredSongs"
            :key="song.id"
            class="song-card"
            :class="{ selected: music.selectedIds.includes(song.id) }"
          >
            <div class="card-top">
              <input
                type="checkbox"
                :checked="music.selectedIds.includes(song.id)"
                :aria-label="`选择${song.title}`"
                @change="music.toggleSelected(song.id)"
              />
              <button
                type="button"
                class="heart-btn"
                :class="{ favorited: song.favorite }"
                :aria-label="`切换${song.title}收藏状态`"
                @click="music.toggleFavorite(song.id)"
              >
                {{ song.favorite ? '♥' : '♡' }}
              </button>
            </div>
            <div class="card-cover" :style="coverStyle(song.id)">
              <span>{{ song.title.slice(0, 1) }}</span>
              <small class="card-duration">{{ song.duration }}</small>
            </div>
            <div class="card-info">
              <strong :title="song.title">{{ song.title }}</strong>
              <p>{{ song.artist }} · {{ song.album }}</p>
              <div class="stars" @mouseleave="hoverRowId = 0">
                <button
                  v-for="n in 5"
                  :key="n"
                  type="button"
                  class="star"
                  :class="{ on: n <= (hoverRowId === song.id ? hoverRating : song.rating) }"
                  :aria-label="`${song.title}评分${n}星`"
                  @mouseenter="hoverRowId = song.id; hoverRating = n"
                  @click="music.setRating(song.id, n)"
                >
                  ★
                </button>
              </div>
            </div>
            <div class="card-actions">
              <button type="button" class="text-btn" @click="openEdit(song)">编辑</button>
              <button
                type="button"
                class="text-btn delete"
                @click="askDelete(`确定删除《${song.title}》吗？`, () => music.removeSong(song.id))"
              >
                删除
              </button>
            </div>
          </article>
        </div>

        <div v-if="music.filteredSongs.length === 0" class="empty">
          <p>🎧</p>
          <strong>没有找到歌曲</strong>
          <span>试试换个关键词，或添加一首新歌吧</span>
        </div>
      </section>
    </main>

    <!-- 新增 / 编辑歌曲弹窗 -->
    <div v-if="showEditor" class="overlay" @click.self="showEditor = false">
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal-head">
          <h3>{{ editingId === null ? '添加歌曲' : '编辑歌曲' }}</h3>
          <button type="button" class="close-btn" aria-label="关闭" @click="showEditor = false">×</button>
        </div>
        <form class="form" @submit.prevent="saveForm">
          <label>
            <span>歌名 *</span>
            <input v-model="form.title" type="text" placeholder="请输入歌名" />
          </label>
          <label>
            <span>歌手 *</span>
            <input v-model="form.artist" type="text" placeholder="请输入歌手" />
          </label>
          <label>
            <span>专辑</span>
            <input v-model="form.album" type="text" placeholder="请输入专辑" />
          </label>
          <label>
            <span>时长（mm:ss）</span>
            <input v-model="form.duration" type="text" placeholder="例如 04:29" />
          </label>
          <div class="form-row">
            <div>
              <span class="field-label">评分</span>
              <div class="form-stars">
                <button
                  v-for="n in 5"
                  :key="n"
                  type="button"
                  class="star"
                  :class="{ on: n <= form.rating }"
                  @click="form.rating = n"
                >
                  ★
                </button>
              </div>
            </div>
            <label class="favorite-check">
              <input v-model="form.favorite" type="checkbox" />
              <span>设为收藏</span>
            </label>
          </div>
          <p v-if="formError" class="form-error">{{ formError }}</p>
          <div class="modal-actions">
            <button type="button" class="ghost-btn" @click="showEditor = false">取消</button>
            <button type="submit" class="primary-btn">保存</button>
          </div>
        </form>
      </div>
    </div>

    <!-- 删除确认弹窗 -->
    <div v-if="confirmState" class="overlay" @click.self="confirmState = null">
      <div class="modal confirm-modal" role="alertdialog" aria-modal="true">
        <h3>确认操作</h3>
        <p>{{ confirmState.title }}</p>
        <div class="modal-actions">
          <button type="button" class="ghost-btn" @click="confirmState = null">取消</button>
          <button type="button" class="danger-btn" @click="runConfirm">确定</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

.app-shell {
  display: flex;
  min-height: 100vh;
  background: #0d0e14;
  color: #f3f4f6;
  font-family: system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif;
}

.sidebar {
  width: 250px;
  flex: 0 0 250px;
  padding: 28px 20px;
  border-right: 1px solid #232534;
  background: linear-gradient(180deg, #151624 0%, #0d0e14 100%);
  display: flex;
  flex-direction: column;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 36px;
}

.brand-mark {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 14px;
  background: linear-gradient(135deg, #a855f7, #ec4899);
  color: #fff;
  box-shadow: 0 8px 20px rgb(168 85 247 / 35%);
}

.brand-mark svg {
  width: 24px;
  height: 24px;
}

.brand h1 {
  margin: 0;
  font-size: 19px;
  letter-spacing: 0.5px;
}

.brand p {
  margin: 2px 0 0;
  color: #8b8fa3;
  font-size: 11px;
}

.nav {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: #b9bdd0;
  font-size: 14px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.nav-item:hover {
  background: #1e2030;
  color: #fff;
}

.nav-item.active {
  background: linear-gradient(135deg, rgb(168 85 247 / 25%), rgb(236 72 153 / 20%));
  color: #fff;
  box-shadow: inset 0 0 0 1px rgb(168 85 247 / 35%);
}

.nav-count {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgb(255 255 255 / 10%);
  font-size: 12px;
}

.stats {
  margin-top: 32px;
  padding: 18px;
  border: 1px solid #262838;
  border-radius: 14px;
  background: #151624;
}

.stats-title {
  margin: 0 0 12px;
  color: #8b8fa3;
  font-size: 12px;
  letter-spacing: 0.08em;
}

.stat-row {
  display: flex;
  justify-content: space-between;
  padding: 7px 0;
  font-size: 13px;
  color: #b9bdd0;
}

.stat-row strong {
  color: #fff;
}

.reset-btn {
  margin-top: auto;
  padding: 10px;
  border: 1px solid #2d3042;
  border-radius: 10px;
  background: transparent;
  color: #b9bdd0;
  font-size: 13px;
  cursor: pointer;
}

.reset-btn:hover {
  border-color: #a855f7;
  color: #fff;
}

.storage-tip {
  margin: 14px 0 0;
  color: #6f7389;
  font-size: 11px;
  line-height: 1.6;
}

.main {
  flex: 1;
  min-width: 0;
  padding: 32px 36px;
}

.topbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 28px;
}

.eyebrow {
  margin: 0 0 6px;
  color: #c084fc;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.2em;
}

.topbar h2 {
  margin: 0;
  font-size: 28px;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.view-switch {
  display: flex;
  padding: 3px;
  height: 40px;
  border: 1px solid #2d3042;
  border-radius: 10px;
  background: #161824;
}

.view-switch button {
  padding: 0 12px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: #8b8fa3;
  font-size: 13px;
  cursor: pointer;
}

.view-switch button.active {
  background: linear-gradient(135deg, #a855f7, #ec4899);
  color: #fff;
  font-weight: 600;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  height: 40px;
  border: 1px solid #2d3042;
  border-radius: 10px;
  background: #161824;
}

.search-box svg {
  width: 17px;
  height: 17px;
  color: #8b8fa3;
}

.search-box input {
  width: 210px;
  border: none;
  outline: none;
  background: transparent;
  color: #fff;
  font-size: 13px;
}

.search-box input::placeholder {
  color: #6f7389;
}

.primary-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 18px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(135deg, #a855f7, #ec4899);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 8px 20px rgb(168 85 247 / 25%);
}

.primary-btn:hover {
  filter: brightness(1.08);
}

.panel {
  overflow: hidden;
  border: 1px solid #262838;
  border-radius: 16px;
  background: #151624;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-bottom: 1px solid #262838;
}

.select-all {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #b9bdd0;
  cursor: pointer;
}

input[type="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: #a855f7;
  cursor: pointer;
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.selected-tip {
  color: #c084fc;
  font-size: 13px;
}

.danger-btn {
  padding: 8px 14px;
  border: 1px solid #ef4444;
  border-radius: 8px;
  background: rgb(239 68 68 / 12%);
  color: #f87171;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.danger-btn:hover:not(:disabled) {
  background: #ef4444;
  color: #fff;
}

.danger-btn:disabled {
  border-color: #34374b;
  background: transparent;
  color: #5c6076;
  cursor: not-allowed;
}

.song-head,
.song-row {
  display: grid;
  grid-template-columns: 34px minmax(180px, 2fr) 1fr 1fr 116px 70px 64px 110px;
  align-items: center;
  gap: 12px;
  padding: 0 20px;
}

.song-head {
  height: 44px;
  border-bottom: 1px solid #262838;
  background: #1a1c2b;
  color: #8b8fa3;
  font-size: 12px;
  font-weight: 600;
}

.song-row {
  min-height: 68px;
  border-bottom: 1px solid #202232;
  transition: background 0.2s;
}

.song-row:last-child {
  border-bottom: none;
}

.song-row:hover {
  background: #1b1d2c;
}

.song-row.selected {
  background: rgb(168 85 247 / 10%);
}

.center {
  text-align: center;
}

.song-main {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.cover {
  display: grid;
  flex: 0 0 42px;
  height: 42px;
  place-items: center;
  border-radius: 10px;
  color: #fff;
  font-size: 18px;
  font-weight: 700;
}

.song-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.song-title-wrap strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
}

.song-title-wrap small {
  color: #8b8fa3;
  font-size: 11px;
}

.cell {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #b9bdd0;
  font-size: 13px;
}

.duration {
  color: #8b8fa3;
  font-variant-numeric: tabular-nums;
}

.stars,
.form-stars {
  display: flex;
  gap: 2px;
}

.star {
  padding: 0 2px;
  border: none;
  background: transparent;
  color: #3d4057;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
}

.star.on {
  color: #fbbf24;
}

.heart-btn {
  border: none;
  background: transparent;
  color: #6f7389;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
  transition: transform 0.15s, color 0.15s;
}

.heart-btn:hover {
  transform: scale(1.15);
}

.heart-btn.favorited {
  color: #f43f5e;
}

.actions {
  display: flex;
  justify-content: center;
  gap: 10px;
}

.text-btn {
  padding: 5px 8px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #c084fc;
  font-size: 13px;
  cursor: pointer;
}

.text-btn:hover {
  background: rgb(168 85 247 / 15%);
}

.text-btn.delete {
  color: #f87171;
}

.text-btn.delete:hover {
  background: rgb(239 68 68 / 15%);
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 18px;
  padding: 20px;
}

.song-card {
  display: flex;
  flex-direction: column;
  padding: 14px;
  border: 1px solid #262838;
  border-radius: 14px;
  background: #1a1c2b;
  transition: border-color 0.2s, transform 0.2s;
}

.song-card:hover {
  border-color: #a855f7;
  transform: translateY(-2px);
}

.song-card.selected {
  border-color: #a855f7;
  background: rgb(168 85 247 / 10%);
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.card-cover {
  position: relative;
  display: grid;
  height: 130px;
  place-items: center;
  border-radius: 12px;
  color: #fff;
  font-size: 46px;
  font-weight: 700;
  text-shadow: 0 4px 16px rgb(0 0 0 / 25%);
}

.card-duration {
  position: absolute;
  right: 10px;
  bottom: 10px;
  padding: 3px 7px;
  border-radius: 6px;
  background: rgb(0 0 0 / 45%);
  color: #fff;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.card-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 12px;
}

.card-info strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
}

.card-info p {
  overflow: hidden;
  margin: 0;
  color: #8b8fa3;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #262838;
}

.empty {
  padding: 64px 20px;
  text-align: center;
  color: #8b8fa3;
}

.empty p {
  margin: 0 0 10px;
  font-size: 36px;
}

.empty strong {
  display: block;
  margin-bottom: 6px;
  color: #e5e7eb;
  font-size: 15px;
}

.empty span {
  font-size: 13px;
}

.overlay {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgb(0 0 0 / 65%);
  backdrop-filter: blur(4px);
  z-index: 20;
}

.modal {
  width: min(440px, 100%);
  padding: 24px;
  border: 1px solid #31344a;
  border-radius: 18px;
  background: #191b2a;
  box-shadow: 0 24px 60px rgb(0 0 0 / 50%);
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}

.modal h3 {
  margin: 0;
  font-size: 18px;
}

.close-btn {
  border: none;
  background: transparent;
  color: #8b8fa3;
  font-size: 24px;
  cursor: pointer;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.form label,
.form-row > div {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form label > span,
.field-label {
  color: #b9bdd0;
  font-size: 12px;
  font-weight: 600;
}

.form input[type="text"] {
  padding: 10px 12px;
  border: 1px solid #32354b;
  border-radius: 9px;
  outline: none;
  background: #12131f;
  color: #fff;
  font-size: 14px;
}

.form input[type="text"]:focus {
  border-color: #a855f7;
}

.form-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.favorite-check {
  flex-direction: row !important;
  align-items: center;
  gap: 8px !important;
  font-size: 13px;
  color: #b9bdd0;
  cursor: pointer;
}

.form-error {
  margin: 0;
  color: #f87171;
  font-size: 13px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 6px;
}

.ghost-btn {
  padding: 9px 16px;
  border: 1px solid #34374b;
  border-radius: 9px;
  background: transparent;
  color: #b9bdd0;
  font-size: 14px;
  cursor: pointer;
}

.ghost-btn:hover {
  border-color: #8b8fa3;
  color: #fff;
}

.confirm-modal p {
  margin: 14px 0 22px;
  color: #b9bdd0;
  font-size: 14px;
}

@media (max-width: 960px) {
  .app-shell {
    flex-direction: column;
  }

  .sidebar {
    width: 100%;
    flex: none;
    border-right: none;
    border-bottom: 1px solid #232534;
  }

  .nav {
    flex-direction: row;
  }

  .stats,
  .reset-btn,
  .storage-tip {
    display: none;
  }

  .main {
    padding: 24px 16px;
  }

  .topbar {
    align-items: stretch;
    flex-direction: column;
  }

  .topbar-actions {
    flex-wrap: wrap;
  }

  .song-head {
    display: none;
  }

  .song-row {
    grid-template-columns: 24px 1fr auto;
    row-gap: 8px;
    padding: 14px;
  }

  .song-row .cell,
  .song-row .stars,
  .song-row .duration,
  .song-row .actions {
    grid-column: 2 / -1;
  }
}
</style>
