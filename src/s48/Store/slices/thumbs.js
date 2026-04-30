import { createSlice } from '@reduxjs/toolkit'

// Ephemeral state for preview thumbnails: active chain and open map
const initialState = {
  activeChain: [], // array of obId strings from root -> leaf
  openById: {}, // { [id]: { open: boolean, chain: string[], level: number, updatedAt: number } }
  lastActivityTs: 0
}

const toId = v => (v == null ? null : String(v))

export const thumbs = createSlice({
  name: 'thumbs',
  initialState,
  reducers: {
    setActiveChain: (state, action) => {
      const chain = (action?.payload?.chain || []).map(String)
      state.activeChain = chain
      state.lastActivityTs = Date.now()
      // If chain is cleared, wipe all open state to ensure a fresh start next time
      if (!chain.length) {
        state.openById = {}
      }
    },
    openThumb: (state, action) => {
      const id = toId(action?.payload?.obId ?? action?.payload?.id)
      if (!id) return
      let chain = (action?.payload?.chain || [id]).map(String)
      // Ensure the chain ends with the opening id
      if (chain[chain.length - 1] !== id) {
        chain = [...chain, id]
      }
      const newLevel = chain.length

      // Helper: compare prefix equality up to len
      const eqPrefix = (a, b, len) => {
        for (let i = 0; i < len; i++) if (String(a[i]) !== String(b[i])) return false
        return true
      }

      // Enforce: only one thumb can exist per level; prune inconsistent/deeper branches
      Object.keys(state.openById).forEach(k => {
        const info = state.openById[k]
        if (!info?.open) return
        const infoChain = (info.chain || []).map(String)
        const infoLevel = infoChain.length
        const minLen = Math.min(infoLevel, newLevel)
        const prefixMatch = eqPrefix(infoChain, chain, minLen)
        // Close if prefix diverges at any compared depth, or if it's deeper than the new chain (prune)
        if (!prefixMatch || infoLevel > newLevel) {
          state.openById[k].open = false
          state.openById[k].updatedAt = Date.now()
        }
      })

      state.openById[id] = {
        ...(state.openById[id] || {}),
        open: true,
        chain,
        level: newLevel,
        updatedAt: Date.now()
      }
      state.activeChain = chain
      state.lastActivityTs = Date.now()
    },
    closeThumb: (state, action) => {
      const id = toId(action?.payload?.obId ?? action?.payload?.id)
      if (!id) return
      if (state.openById[id]) {
        state.openById[id].open = false
        state.openById[id].updatedAt = Date.now()
      }
      // If the closing id is part of the activeChain, clear it for safety
      if (Array.isArray(state.activeChain) && state.activeChain.includes(id)) {
        state.activeChain = []
      }
    },
    closeAllThumbs: state => {
      // Hard reset so no stale entries remain
      state.openById = {}
      state.activeChain = []
      state.lastActivityTs = Date.now()
    },
    pruneBelow: (state, action) => {
      const id = toId(action?.payload?.obId ?? action?.payload?.id)
      if (!id) return
      // Close any open thumb whose chain includes the id and is deeper than it
      Object.keys(state.openById).forEach(k => {
        const info = state.openById[k]
        if (!info?.open || !Array.isArray(info?.chain)) return
        const idx = info.chain.indexOf(id)
        if (idx !== -1 && info.chain.length > idx + 1) {
          state.openById[k].open = false
          state.openById[k].updatedAt = Date.now()
        }
      })
      // Adjust active chain if needed
      if (state.activeChain.includes(id)) {
        const idx = state.activeChain.indexOf(id)
        state.activeChain = state.activeChain.slice(0, idx + 1)
      }
    }
  }
})

export const { setActiveChain, openThumb, closeThumb, closeAllThumbs, pruneBelow } = thumbs.actions

export default thumbs.reducer
