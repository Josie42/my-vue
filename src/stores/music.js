import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

const STORAGE_KEY = 'my-vue-music-playlist'

const defaultSongs = [
  { id: 1, title: '晴天', artist: '周杰伦', album: '叶惠美', duration: '04:29', favorite: true, rating: 5 },
  { id: 2, title: '起风了', artist: '买辣椒也用券', album: '起风了', duration: '05:11', favorite: true, rating: 5 },
  { id: 3, title: '平凡之路', artist: '朴树', album: '猎户星座', duration: '05:04', favorite: false, rating: 4 },
  { id: 4, title: '夜曲', artist: '周杰伦', album: '十一月的萧邦', duration: '03:46', favorite: false, rating: 4 },
  { id: 5, title: '成都', artist: '赵雷', album: '无法长大', duration: '05:28', favorite: true, rating: 5 },
  { id: 6, title: '光年之外', artist: '邓紫棋', album: '光年之外', duration: '03:55', favorite: false, rating: 3 },
]

function loadSongs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // 缓存损坏时回退到默认歌单
  }
  return structuredClone(defaultSongs)
}

// 音乐歌单仓库：Pinia 组合式 API + localStorage 持久化
export const useMusicStore = defineStore('music', () => {
  const songs = ref(loadSongs())
  const keyword = ref('')
  const onlyFavorite = ref(false)
  const selectedIds = ref([])

  // 深度监听歌曲变化，自动写入浏览器缓存
  watch(
    songs,
    (value) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
      } catch {
        // 忽略存储配额异常
      }
    },
    { deep: true }
  )

  const filteredSongs = computed(() =>
    songs.value.filter((song) => {
      if (onlyFavorite.value && !song.favorite) return false
      const text = keyword.value.trim().toLowerCase()
      if (!text) return true
      return [song.title, song.artist, song.album]
        .some((field) => String(field).toLowerCase().includes(text))
    })
  )

  const totalCount = computed(() => songs.value.length)
  const favoriteCount = computed(() => songs.value.filter((song) => song.favorite).length)
  const allFilteredSelected = computed(
    () =>
      filteredSongs.value.length > 0 &&
      filteredSongs.value.every((song) => selectedIds.value.includes(song.id))
  )

  function nextId() {
    return songs.value.reduce((max, song) => Math.max(max, song.id), 0) + 1
  }

  function addSong(data) {
    songs.value.unshift({
      id: nextId(),
      title: data.title.trim(),
      artist: data.artist.trim(),
      album: data.album.trim(),
      duration: data.duration.trim() || '00:00',
      favorite: Boolean(data.favorite),
      rating: Number(data.rating) || 0,
    })
  }

  function updateSong(id, data) {
    const song = songs.value.find((item) => item.id === id)
    if (!song) return
    song.title = data.title.trim()
    song.artist = data.artist.trim()
    song.album = data.album.trim()
    song.duration = data.duration.trim() || '00:00'
    song.favorite = Boolean(data.favorite)
    song.rating = Number(data.rating) || 0
  }

  function removeSong(id) {
    songs.value = songs.value.filter((song) => song.id !== id)
    selectedIds.value = selectedIds.value.filter((selectedId) => selectedId !== id)
  }

  function removeSelected() {
    const ids = new Set(selectedIds.value)
    songs.value = songs.value.filter((song) => !ids.has(song.id))
    selectedIds.value = []
  }

  function toggleFavorite(id) {
    const song = songs.value.find((item) => item.id === id)
    if (song) song.favorite = !song.favorite
  }

  function setRating(id, rating) {
    const song = songs.value.find((item) => item.id === id)
    if (song) song.rating = rating
  }

  function toggleSelected(id) {
    if (selectedIds.value.includes(id)) {
      selectedIds.value = selectedIds.value.filter((selectedId) => selectedId !== id)
    } else {
      selectedIds.value.push(id)
    }
  }

  function toggleSelectAllFiltered() {
    if (allFilteredSelected.value) {
      const visible = new Set(filteredSongs.value.map((song) => song.id))
      selectedIds.value = selectedIds.value.filter((id) => !visible.has(id))
    } else {
      selectedIds.value = filteredSongs.value.map((song) => song.id)
    }
  }

  function resetToDefault() {
    songs.value = structuredClone(defaultSongs)
    selectedIds.value = []
  }

  return {
    songs,
    keyword,
    onlyFavorite,
    selectedIds,
    filteredSongs,
    totalCount,
    favoriteCount,
    allFilteredSelected,
    addSong,
    updateSong,
    removeSong,
    removeSelected,
    toggleFavorite,
    setRating,
    toggleSelected,
    toggleSelectAllFiltered,
    resetToDefault,
  }
})
