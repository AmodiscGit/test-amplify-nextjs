import React, { useEffect, useMemo } from 'react'
import { useSelector } from 'react-redux'
import { Box, Stack, Typography, CircularProgress } from '@mui/material'

/**
 * MetaUpdateWaiter
 * Window-modal content that waits for metadata vid to change, then calls closeModal().
 * Props:
 * - nameSpace: string
 * - initialVid: any
 * - closeModal: function
 * - message?: string
 * - highlightKey?: string // optional: briefly highlight this control when vid changes
 */
const MetaUpdateWaiter = ({ nameSpace, initialVid, closeModal, message = 'Applying changes…', highlightKey }) => {
  const nsKey = useMemo(() => (nameSpace ? nameSpace.split('>>')[0] : undefined), [nameSpace])
  const currentVid = useSelector(state => state?.metadata?.metaData?.[nsKey]?.vid)

  useEffect(() => {
    if (currentVid && currentVid !== initialVid) {
      // Attempt to highlight the affected control shortly after vid changes
      if (highlightKey) {
        setTimeout(() => {
          try {
            const sel = `[data-control-key="${highlightKey}"]`
            const el = document.querySelector(sel)
            if (el) {
              // Create stylesheet once
              const existing = document.getElementById('s48-dev-flash-style')
              const css = `@keyframes s48-dev-flash-anim {0%{background-color: rgba(0,200,83,0.16);} 100%{background-color: transparent;}} .s48-dev-flash{animation:s48-dev-flash-anim 12s ease-in-out 1;}`
              if (!existing) {
                const style = document.createElement('style')
                style.id = 's48-dev-flash-style'
                // Subtle fade of background only (no outline/box-shadow), similar area to validation error styling
                style.textContent = css
                document.head.appendChild(style)
              } else if (existing.textContent !== css) {
                existing.textContent = css
              }

              // Pick the best target:
              // 1) Inputs: error node/FormControl/input/textarea/contenteditable
              // 2) Layouts: visible background-bearing element (Card/Paper/Accordion/TabPanel/Tabs/etc)
              const inputTarget =
                el.querySelector('.Mui-error, .MuiFormControl-root, input, textarea, [contenteditable="true"]') || null
              let target = inputTarget
              if (!target) {
                // Try common MUI containers that own the visual background
                target =
                  el.querySelector(
                    '.MuiCard-root, .MuiPaper-root, .MuiAccordion-root, .MuiTabPanel-root, .MuiTabs-root, .MuiCardContent-root'
                  ) || null
                // As a fallback, find the first descendant with a non-transparent background
                if (!target) {
                  const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT)
                  let node = walker.currentNode
                  while ((node = walker.nextNode())) {
                    try {
                      const bg = window.getComputedStyle(node).backgroundColor
                      if (bg && bg !== 'transparent' && !/rgba\(0,\s*0,\s*0,\s*0\)/.test(bg)) {
                        target = node
                        break
                      }
                    } catch {}
                  }
                }
                if (!target) target = el.firstElementChild || el
              }
              el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
              // Always flash only the chosen visual target to avoid background (wrapper) highlight
              target.classList.add('s48-dev-flash')
              setTimeout(() => target.classList.remove('s48-dev-flash'), 12100)
            }
          } catch {}
        }, 150)
      }
      closeModal?.()
    }
  }, [currentVid, initialVid, closeModal, highlightKey])

  // Safety timeout in case vid does not change (e.g., no-op write)
  useEffect(() => {
    const t = setTimeout(() => closeModal?.(), 12000)
    return () => clearTimeout(t)
  }, [closeModal])

  return (
    <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      <Stack direction='row' spacing={2} alignItems='center'>
        <CircularProgress size={22} />
        <Typography variant='body2'>{message}</Typography>
      </Stack>
    </Box>
  )
}

export default MetaUpdateWaiter

export const openMetaUpdateWaiter = ({
  openModal,
  closeModal,
  nameSpace,
  initialVid,
  message,
  highlightKey,
  width = 28,
  height = 16
}) => {
  if (!openModal) return
  openModal({
    component: (
      <MetaUpdateWaiter
        nameSpace={nameSpace}
        initialVid={initialVid}
        closeModal={closeModal}
        message={message}
        highlightKey={highlightKey}
      />
    ),
    width,
    height
  })
}
