// InputHOC.js
import React from 'react'
import { connect } from 'react-redux'
import { alpha } from '@mui/material/styles'
import { debounce } from 'lodash'
import FormControl from '@mui/material/FormControl'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Icon from 'src/@core/components/icon'
import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'
import { emitApplicationEvent } from 'src/s48/Store/slices/global'
import { openWindow, focusWindow } from 'src/s48/Store/slices/windowmanager'
import { setProperty, setProperties } from 'src/s48/Store/slices/objects'
import PropertyEditorModal from '../../windows/devComponents/PropertyEditorModal'
import FieldKeyPrompt from '../../windows/devComponents/FieldKeyPrompt'
import MetaUpdateWaiter, { openMetaUpdateWaiter } from '../../windows/devComponents/MetaUpdateWaiter'
import PropertyValidations from '../../windows/devComponents/propertyEditorCommponents/PropertyValidations'
import ColumnDefinitionEditorDialog from '../../tableControls/ColumnDefinitionEditorDialog'
import * as columnLib from '../../tableControls/columnLibrary'
import {
  Box as MuiBox,
  Button as MuiButton,
  Stack as MuiStack,
  Typography as MuiTypography,
  TextField as MuiTextField
} from '@mui/material'
import { Slider as MuiSlider } from '@mui/material'
import { focusControl } from '../focusManager'
import { modifyMetaData } from 'src/s48/Store/slices/metaData'
import { parseTemplate } from 'src/s48/Utilities/templateStringParser'
import { evaluateExpression } from 'src/s48/Utilities/calcUtils'
import { runLogic } from 'src/s48/Utilities/logicUtils'

// Match ControlRenderer's visibility rules so sibling detection is accurate
const propertyConditionCheck = (params, formObject) => {
  if (!params) return true
  const { key, value, condition, pattern } = params
  const fieldValue = formObject?.[key]
  switch (condition) {
    case 'EQUALS':
      return fieldValue === value
    case 'NOT_EQUALS':
      return fieldValue !== value
    case 'INCLUDES':
      return Array.isArray(fieldValue) && fieldValue.includes(value)
    case 'EXISTS':
      return fieldValue !== undefined && fieldValue !== null && fieldValue !== ''
    case 'NOT_EXISTS':
      return fieldValue === undefined || fieldValue === null || fieldValue === ''
    case 'STARTS_WITH':
      return typeof fieldValue === 'string' && typeof value === 'string' && fieldValue.startsWith(value)
    case 'GT':
      return fieldValue > value
    case 'GTE':
      return fieldValue >= value
    case 'LT':
      return fieldValue < value
    case 'LTE':
      return fieldValue <= value
    case 'REGEX':
      if (typeof fieldValue === 'string' && typeof pattern === 'string') {
        try {
          const regex = new RegExp(pattern)
          return regex.test(fieldValue)
        } catch (e) {
          return false
        }
      }
      return false
    default:
      return true
  }
}

const isVisibleCalcLocal = ({ prop, formObject }) => {
  // valuesVisibility precedence
  if (prop?.valuesVisibility) {
    let visible = false
    if (Array.isArray(prop.valuesVisibility)) {
      for (const vis of prop.valuesVisibility) {
        if (propertyConditionCheck(vis, formObject)) {
          visible = true
          break
        }
      }
    } else {
      visible = propertyConditionCheck(prop.valuesVisibility, formObject)
    }
    if (visible === false) return false
  }

  // Namespace-based visibility
  if (prop?.nsVisibility || prop?.nameSpaceVisibility) {
    const _visibility = prop?.nsVisibility ?? prop?.nameSpaceVisibility
    if (Array.isArray(_visibility)) {
      const hasNS = _visibility.includes(formObject?.nameSpace)
      if (!hasNS) return false
    }
  }

  // Explicit visible flags
  if (prop?.visible === false || prop?.visible?.value === false) return false

  // Required fields for visibility
  if (prop?.visible?.required) {
    try {
      let disableCount = 0
      prop.visible.required.forEach(req => {
        if (req.value) {
          if (req.value !== formObject[req.key]) disableCount++
        } else if (!formObject[req.key] || formObject[req.key] === '') {
          disableCount++
        }
      })
      if (disableCount > 0) return false
    } catch {}
  }

  // Conditional logic
  if (prop?.visible?.conditions) {
    const calc = runLogic(prop.visible.conditions, { formObject })
    if (calc !== true) return false
  }

  // Hidden flag should also suppress visibility
  if (prop?.hidden?.value === true || prop?.hidden === true) return false
  return true
}

// Module-scope flag so newly mounted controls (e.g., after tab auto-select) know a drag is already active
let __s48DndActive = false
// Global dev-hover owner so only one control/layout shows dev rollover at a time
let __s48DevHoverOwner = null
// Global flag to indicate a dev edit dialog is open; used to suppress drag-hover behavior
let __s48DevEditingActive = false

// Wrapper to mark editing active while a dev dialog is open and ensure very high stacking
const DevEditGuard = ({ children, owner }) => {
  React.useEffect(() => {
    try {
      __s48DevEditingActive = true
      window.__s48DevEditingActive = true
      window.dispatchEvent(new CustomEvent('s48:dev-editing', { detail: { active: true, owner } }))
    } catch {}
    return () => {
      try {
        __s48DevEditingActive = false
        window.__s48DevEditingActive = false
        window.dispatchEvent(new CustomEvent('s48:dev-editing', { detail: { active: false, owner } }))
      } catch {}
    }
  }, [owner])
  return <MuiBox sx={{ position: 'relative', zIndex: 9999999999, pointerEvents: 'auto' }}>{children}</MuiBox>
}

const inputBase = WrappedComponent => {
  class InputBaseHOC extends React.Component {
    constructor(props) {
      super(props)

      this.prop = props.prop
      const propKey = props.prop.key

      this.isVisible = props.isVisible
      this.isDevMode = props?.devMode ?? false
      this.openModal = props.openModal
      this.closeModal = props.closeModal
      this.validateProperty = props.validateProperty
      this.validateProperty = props.propValidationState

      this.propValidationState = props.propValidationState

      let propValue = props.formObject[propKey]
      this.obId = props?.formObject?.obId
      this.defaultValue = props?.prop?.defaultValue

      this.state = {
        anchorEl: null,
        menuOpen: false,
        isHovered: false,
        isHandleHovered: false,
        isDragging: false,
        isDraggedOverLeft: false,
        isDraggedOverRight: false,
        isLastRenderedSibling: false,
        showEditDialog: false,
        inputValue: propValue ?? '',
        contextMenu: null // { mouseX, mouseY } or null
      }
      this.enterTimer = null
      this.lastInputValue = { key: '', value: '', propMetaData: null }
      this.debouncedUpdate = debounce(this.updateProperty, 200)

      // Ref to the control container so we can adjust label behavior in dev mode
      this.containerRef = React.createRef()
      this.labelObserver = null

      // bind helpers for gating
      this.onDevHoverOwnerEvent = this.onDevHoverOwnerEvent.bind(this)
    }

    componentDidMount() {
      this.forceLabelShrinkIfDev()
    }

    componentDidUpdate() {
      this.forceLabelShrinkIfDev()
    }

    // Keep the label floated (shrunk) in dev mode so the drag handle remains accessible even when empty
    forceLabelShrinkIfDev = () => {
      try {
        if (!this.props?.devMode) return
        const root = this.containerRef?.current
        if (!root) return

        const ensureShrink = node => {
          try {
            const lbls = node.querySelectorAll('.MuiInputLabel-root, .MuiFormLabel-root, [data-shrinkable-label]')
            if (!lbls || lbls.length === 0) return false
            lbls.forEach(el => el.classList.add('MuiInputLabel-shrink'))
            return true
          } catch {
            return false
          }
        }
        const applied = ensureShrink(root)
        if (!this.labelObserver) {
          this.labelObserver = new MutationObserver(() => {
            if (this.props?.devMode) ensureShrink(root)
          })
          this.labelObserver.observe(root, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ['class']
          })
        }
        if (!applied) setTimeout(() => ensureShrink(root), 0)
      } catch {}
    }

    componentDidMount() {
      // Track global drag state so we can show drop zones only while dragging a control
      document.addEventListener('dragstart', this.onAnyDragStart, true)
      document.addEventListener('dragend', this.onAnyDragEnd, true)
      // Also track dragenter/leaves so ControlLibraryPanel drags (application/json) can show zones
      document.addEventListener('dragenter', this.onAnyDragEnter, true)
      document.addEventListener('dragleave', this.onAnyDragLeave, true)
      // Do NOT listen for 'drop' in capture phase; it can fire before our onDrop handlers
      window.addEventListener('blur', this.onAnyDragEnd, true)
      // Listen for dev-hover owner changes and release on blur
      try {
        window.addEventListener('s48:dev-hover-owner', this.onDevHoverOwnerEvent)
        window.addEventListener('blur', this.releaseDevHoverOwner, true)
      } catch {}
      // Initialize from global flag in case we mounted mid-drag (e.g., after tab auto-select)
      if (this.state.isDragging !== __s48DndActive) {
        this.setState({ isDragging: __s48DndActive }, () => {
          if (__s48DndActive) this.computeIsLastRenderedSibling()
        })
      }
      // Highlight support: style and focus first highlighted
      try {
        if (this.props?.prop?.highlight === true) {
          const node = this.containerRef?.current
          if (node) {
            // Inject global CSS (once) for the highlight animation using a CSS variable for dynamic color
            const ensureHighlightCSS = () => {
              try {
                // If style already exists (old version), replace it so changes apply without full reload in dev
                let styleEl = document.getElementById('s48-highlight-style')
                if (styleEl) {
                  // allow reinjection with updated rules
                  styleEl.parentElement.removeChild(styleEl)
                  window.__s48HighlightCSSInjected = false
                }
                if (window.__s48HighlightCSSInjected) return
                styleEl = document.createElement('style')
                styleEl.id = 's48-highlight-style'
                styleEl.textContent = `/* Highlight animation (thin border fade to 20% opacity) */\n.s48-highlight-input{position:relative;}\n.s48-highlight-input::after{content:'';position:absolute;inset:0;pointer-events:none;border:1px solid var(--s48-highlight-color);border-radius:inherit;opacity:1;animation:s48HighlightBorderFade 15s linear forwards;}\n@keyframes s48HighlightBorderFade{0%{opacity:1;}60%{opacity:0.4;}100%{opacity:0.2;}}`
                document.head.appendChild(styleEl)
                window.__s48HighlightCSSInjected = true
              } catch {}
            }
            ensureHighlightCSS()

            // Derive info bar color (try MUI CSS variable first, fallback to theme palette guess or default)
            let infoColor = '#0288d1'
            try {
              const rootStyles = getComputedStyle(document.documentElement)

              const cssVar =
                rootStyles.getPropertyValue('--mui-palette-info-main') ||
                rootStyles.getPropertyValue('--mui-palette-infoMain')
              if (cssVar && cssVar.trim()) infoColor = cssVar.trim()
            } catch {}

            node.style.setProperty('--s48-highlight-color', infoColor)
            node.classList.add('s48-highlight-input')
            node.setAttribute('data-highlight', 'true')

            // Keep final 20% opacity border (no cleanup of var so consistent color if inspected)
          }
          // Focus only the first highlighted control globally
          if (typeof window !== 'undefined' && !window.__s48FirstHighlightFocused) {
            const input = this.containerRef?.current?.querySelector('input,textarea,select,[tabindex]')
            if (input && typeof input.focus === 'function') {
              setTimeout(() => {
                try {
                  input.focus({ preventScroll: false })
                } catch {}
              }, 0)
              window.__s48FirstHighlightFocused = true
            }
          }
        }
      } catch {}
    }

    componentWillUnmount() {
      document.removeEventListener('dragstart', this.onAnyDragStart, true)
      document.removeEventListener('dragend', this.onAnyDragEnd, true)
      document.removeEventListener('dragenter', this.onAnyDragEnter, true)
      document.removeEventListener('dragleave', this.onAnyDragLeave, true)
      // no drop listener attached
      window.removeEventListener('blur', this.onAnyDragEnd, true)
      try {
        window.removeEventListener('s48:dev-hover-owner', this.onDevHoverOwnerEvent)
        window.removeEventListener('blur', this.releaseDevHoverOwner, true)
      } catch {}
      try {
        this.labelObserver?.disconnect?.()
      } catch {}
    }

    getHoverOwnerId = () => {
      try {
        const base = this.props?.winId ? `win:${this.props.winId}` : `ob:${this.props?.formObject?.obId}`
        return `${base}/${this.props?.prop?.key}`
      } catch {
        return null
      }
    }

    announceHoverOwner = owner => {
      try {
        const evt = new CustomEvent('s48:dev-hover-owner', { detail: { owner } })
        window.dispatchEvent(evt)
      } catch {}
    }

    releaseDevHoverOwner = () => {
      try {
        const id = this.getHoverOwnerId()
        if (__s48DevHoverOwner && __s48DevHoverOwner === id) {
          __s48DevHoverOwner = null
          this.announceHoverOwner(null)
        }
      } catch {}
    }

    onDevHoverOwnerEvent(e) {
      try {
        const owner = e?.detail?.owner || null
        const id = this.getHoverOwnerId()
        if (owner && owner !== id) {
          // Another control owns hover; hide our rollover if showing
          if (this.state.isHovered) this.setState({ isHovered: false, isHandleHovered: false, anchorEl: null })
        }
      } catch {}
    }

    onAnyDragStart = e => {
      // Only care in dev mode and when dragging one of our controls
      if (!this.props?.devMode) return
      // Suppress while a dev edit dialog is open
      if (__s48DevEditingActive || window.__s48DevEditingActive) return
      try {
        const controlNode = e?.target?.closest?.('[data-control-key]')
        const isControl = Boolean(controlNode)
        const handleNode = e?.target?.closest?.('[data-dnd-handle="true"]')
        // Drag can start from handle even if container isn't draggable
        if (isControl && (handleNode || controlNode?.draggable === true) && this.state.isDragging !== true) {
          try {
            console.log('[DND] dragstart')
          } catch {}
          __s48DndActive = true
          this.setState({ isDragging: true })
        }
      } catch {}
    }

    // Detect ControlLibraryPanel drags (application/json) for input controls (non-layout types)
    onAnyDragEnter = e => {
      if (!this.props?.devMode) return
      // Suppress while a dev edit dialog is open
      if (__s48DevEditingActive || window.__s48DevEditingActive) return
      try {
        const di = window.devInspectorDrag
        if (di?.active) {
          // Hybrid controls should show input zones as well
          const treatAsInput = !di.isLayout || di.isHybrid === true
          __s48DndActive = treatAsInput
          if (treatAsInput) {
            if (!this.state.isDragging) this.setState({ isDragging: true }, () => this.computeIsLastRenderedSibling())
          } else {
            if (this.state.isDragging) this.setState({ isDragging: false })
          }
          return
        }
        // If an internal layout drag is in progress and the dragged type is a hybrid (e.g., LISTGRID), show input zones
        if (window?.layoutControlDragActive && window?.currentLayoutDraggedType) {
          const hybridTypes = ['LISTGRID', 'INPUT_LAYOUT', 'BUTTONROW']
          if (hybridTypes.includes(window.currentLayoutDraggedType)) {
            __s48DndActive = true
            if (!this.state.isDragging) this.setState({ isDragging: true }, () => this.computeIsLastRenderedSibling())
            return
          }
        }

        // Fallback: parse dataTransfer for older paths
        const isJson =
          e?.dataTransfer?.types?.includes?.('application/json') ||
          e?.dataTransfer?.types?.contains?.('application/json')
        if (!isJson) return
        const data = e.dataTransfer.getData('application/json')
        if (!data) return
        const parsed = JSON.parse(data)
        if (parsed?.type === 'DRAGGABLE_CONTROL') {
          const layoutTypes = [
            'CARD',
            'BOX',
            'ACCORDION',
            'TAB',
            'TABS',
            'ROW',
            'COLUMNS',
            'DIVIDER',
            'SPACER',
            'ALERT',
            'PATH'
          ]
          const isLayout = layoutTypes.includes(parsed.controlType)
          if (!isLayout) {
            __s48DndActive = true
            if (!this.state.isDragging) this.setState({ isDragging: true }, () => this.computeIsLastRenderedSibling())
          } else {
            __s48DndActive = false
            if (this.state.isDragging) this.setState({ isDragging: false })
          }
        }
      } catch {}
    }

    onAnyDragLeave = e => {
      if (!this.props?.devMode) return
      // When leaving the window/document entirely
      if (!e.relatedTarget) {
        // don't instantly hide; allow drop handlers first
        setTimeout(() => {
          const di = window?.devInspectorDrag
          __s48DndActive = Boolean(di?.active) && (!di?.isLayout || di?.isHybrid === true)
          if (this.state.isDragging) this.setState({ isDragging: false })
        }, 0)
      }
    }

    onAnyDragEnd = () => {
      if (this.state.isDragging !== false) {
        try {
          console.log('[DND] dragend/drop')
        } catch {}
        // Delay clearing drag state to allow drop handlers on overlays to execute first
        setTimeout(() => {
          __s48DndActive = false
          if (this.state.isDragging) this.setState({ isDragging: false })
        }, 0)
      }
    }

    componentDidUpdate(prevProps) {
      const { formObject, prop } = this.props
      const newPropValue = formObject[prop.key]
      const oldValue = prevProps.formObject[prevProps.prop.key]

      if (this?.defaultValue && newPropValue === undefined && oldValue === undefined) {
        // Apply the default value as-is; normalization is handled centrally by the object proxy

        this.props.dispatch(setProperty({ obId: this.obId, value: this?.defaultValue, prop: this.prop }))
        this.setState({ inputValue: this?.defaultValue })
      } else {
        if (newPropValue !== oldValue) {
          this.setState({ inputValue: newPropValue })
          //console.log(`========= InputBaseHOC componentDidUpdate.. no default value`)
        }
      }
    }

    updateProperty = () => {
      const { key, value } = this.lastInputValue
      const propMetaData = this.props?.prop || this.lastInputValue?.propMetaData || {}

      // If transform mappings exist, compute them and persist as a batch
      const transformMap = propMetaData?.transform
      if (transformMap && typeof transformMap === 'object') {
        try {
          const formObject = this.props?.formObject || {}
          // Build context with the pending change applied
          const updated = { ...formObject, [key]: value }
          const extra = this.lastInputValue?.extraContext || {}

          const ctx = {
            value,
            data: updated,
            ...updated,
            // optional extras from specific controls (e.g., lookup selected option)
            ...extra,
            selected: extra.selected || extra.option || extra.selectedOption,
            option: extra.option || extra.selected || extra.selectedOption,
            label: extra.label
          }

          const results = []
          // Always include the source field itself first
          results.push({ key, value, prop: propMetaData })

          for (const [tKey, template] of Object.entries(transformMap)) {
            let tVal = template
            if (typeof template === 'string') {
              // Support either ${...} or {...} template syntax by normalizing to ${...}
              let tpl = template
              if (!tpl.includes('${') && /\{[^}]+\}/.test(tpl)) {
                tpl = tpl.replace(/\{([^}]+)\}/g, '${$1}')
              }
              try {
                tVal = parseTemplate(tpl, ctx)
              } catch (e) {
                console.warn('transform parse failed for key', tKey, e?.message)
              }

              // If the parsed value looks like a simple math expression, evaluate it
              if (typeof tVal === 'string') {
                const expr = tVal.replace(/,/g, '').trim()
                const safePattern = /^[0-9+\-*/().\s]+$/
                if (expr && safePattern.test(expr)) {
                  try {
                    const { result, status } = evaluateExpression(expr)
                    if (status === 'ok') tVal = result
                  } catch {}
                }
              }
            }
            results.push({ key: tKey, value: tVal })
          }
          this.props.dispatch(setProperties({ obId: this.obId, data: results, prop: propMetaData }))
          return
        } catch (e) {
          console.warn('updateProperty transform failed', e?.message)
        }
      }

      // Fallback: simple single-field update
      this.props.dispatch(setProperty({ obId: this.obId, value, prop: propMetaData }))
    }

    updateProperties = values => {
      this.props.dispatch(setProperties({ obId: this.obId, data: values, prop: propMetaData }))
    }

    handleInputChange = (key, value, propMetaData = null) => {
      // Block changes when prop is explicitly readonly or derived/computed via textTemplate
      if (this.props?.prop?.readonly === true || Boolean(this.props?.prop?.textTemplate)) {
        return
      }
      // In dev mode, if the UI is rendering a temporary space for empty fields, do not persist it
      if (this.props?.devMode && typeof value === 'string' && value === ' ') {
        // Treat as empty for persistence
        this.lastInputValue = {
          key,
          value: '',
          propMetaData: this.props?.prop || propMetaData || {},
          extraContext: propMetaData?.__transformContext || null
        }
      } else {
        this.lastInputValue = {
          key,
          value,
          propMetaData: this.props?.prop || propMetaData || {},
          extraContext: propMetaData?.__transformContext || null
        }
      }
      this.debouncedUpdate()
      // Keep local state aligned with the raw value so the component reflects immediate typing
      this.setState({ inputValue: value })
    }

    hasError = () => {
      const { validation, prop } = this.props
      if (validation) {
        try {
          if (validation.propMessages[prop.key]) return true
          return false
        } catch {}
      }
      return false
    }

    getPropValidationState = () => {
      const { validation, prop } = this.props
      if (validation) {
        try {
          return validation.propMessages[prop.key]
        } catch {}
      }
      return false
    }

    getErrorMessage = () => {
      const { validation } = this.props
      if (validation) {
        try {
          if (validation?.propMessages) return '*'
          return null
        } catch {
          return null
        }
      }
      return null
    }

    errorStyle = () => {
      if (this.hasError()) return { backgroundColor: '#FDC9C9', paddingLeft: '4px', paddingRight: '4px' }
      else return {}
    }

    handleMouseEnter = event => {
      clearTimeout(this.enterTimer)
      //console.log('Mouse Enter:', event.currentTarget) // Debugging
      this.enterTimer = setTimeout(() => {
        try {
          const id = this.getHoverOwnerId()
          // Gate: only allow if no owner or already ours
          if (__s48DevHoverOwner && __s48DevHoverOwner !== id) return
          if (!this.state.isHovered) {
            __s48DevHoverOwner = id
            this.announceHoverOwner(id)
            this.setState({ isHovered: true, anchorEl: event.currentTarget }, () => {
              this.computeIsLastRenderedSibling()
            })
          }
        } catch {}
      }, 150)
    }

    handleMouseLeave = () => {
      clearTimeout(this.enterTimer)
      // console.log('Mouse Leave') // Debugging
      this.setState({ isHovered: false, isHandleHovered: false, anchorEl: null })
      // Release ownership so other controls/layouts can show their rollover
      this.releaseDevHoverOwner()
    }

    computeIsLastRenderedSibling = () => {
      try {
        const el = this.containerRef?.current
        if (!el) return
        // Find nearest layout/content container (one level up is typical)
        const parent = el.parentElement
        if (!parent) return
        // Get all wrappers that represent controls within this container
        const nodes = Array.from(parent.querySelectorAll('[data-control-key]'))
        if (!nodes || nodes.length === 0) return
        // Normalize to each node's closest wrapper that has the attribute
        const wrappers = Array.from(new Set(nodes.map(n => n.closest('[data-control-key]')).filter(Boolean)))

        // Visible wrappers only
        const visibleWrappers = wrappers
          .map(node => ({ node, rect: node.getBoundingClientRect?.() }))
          .filter(x => x.rect && x.rect.width > 0 && x.rect.height > 0)
        if (visibleWrappers.length === 0) return
        // Determine the visually last by bottom then right (handles wrapping/rows)
        visibleWrappers.sort((a, b) => {
          if (a.rect.bottom !== b.rect.bottom) return a.rect.bottom - b.rect.bottom
          return a.rect.right - b.rect.right
        })
        const lastVisible = visibleWrappers[visibleWrappers.length - 1]?.node
        const myWrapper = el.closest('[data-control-key]') || el
        const isLast = Boolean(lastVisible && (myWrapper === lastVisible || lastVisible.contains(myWrapper)))
        if (this.state.isLastRenderedSibling !== isLast) this.setState({ isLastRenderedSibling: isLast })
      } catch {}
    }

    handleFocus = () => {}
    handleClick = () => this.props.dispatch(focusWindow({ id: this.obId }))

    handleDragStart = e => {
      // Start drag when initiated from the explicit handle (the label span)
      const fromHandle = e?.target?.closest?.('[data-dnd-handle="true"]')
      if (!fromHandle) {
        try {
          e.preventDefault()
        } catch {}
        return
      }
      // Save this control's prop.key in the dataTransfer
      e.dataTransfer.setData('text/plain', this.props.prop.key)
      try {
        e.dataTransfer.setData(
          'application/json',
          JSON.stringify({ type: 'INTERNAL_CONTROL', key: this.props.prop.key, controlType: this.props.prop?.type })
        )
      } catch {}
      console.log('drag start:', this.props.prop.key)
    }

    handleDragOver = e => {
      e.preventDefault()
    }

    handleDragOverLeft = e => {
      e.preventDefault()
      if (!this.state.isDraggedOverLeft) this.setState({ isDraggedOverLeft: true })
    }

    handleDragLeaveLeft = () => {
      if (this.state.isDraggedOverLeft) this.setState({ isDraggedOverLeft: false })
    }

    handleDragOverRight = e => {
      e.preventDefault()
      if (!this.state.isDraggedOverRight) this.setState({ isDraggedOverRight: true })
    }

    handleDragLeaveRight = () => {
      if (this.state.isDraggedOverRight) this.setState({ isDraggedOverRight: false })
    }

    handleDropLeft = e => {
      e.preventDefault()
      // Prefer DevInspector JSON payload when present
      let jsonPayload = null
      try {
        const data = e.dataTransfer.getData('application/json')
        if (data) jsonPayload = JSON.parse(data)
      } catch {}
      if (jsonPayload?.type === 'DRAGGABLE_CONTROL') {
        try {
          console.log('[DND Drop]', {
            dropAction: 'new',
            itemKey: jsonPayload.id || jsonPayload.key || jsonPayload.controlType || 'unknown',
            targetKey: this.props.prop.key,
            position: 'left',
            controlType: jsonPayload.controlType
          })
        } catch {}
        // Prompt for unique field key then insert before target
        const targetKey = this.props.prop.key
        const controlType = jsonPayload.controlType
        const existingKeys = this.props?.metaDataKeys || []
        const initialKey = `${(controlType || 'field').toLowerCase()}_${Date.now().toString().slice(-5)}`
        this.openModal({
          component: (
            <FieldKeyPrompt
              initialKey={initialKey}
              initialLabel={jsonPayload?.label}
              existingKeys={existingKeys}
              controlType={controlType}
              initialColsize={jsonPayload?.defaultColsize ?? undefined}
              onConfirm={(newKey, newLabel, newColsize) => {
                this.closeModal()
                const ns = this.props.formObject?.nameSpace
                const initialVid = this.props?.metaDataVid
                this.props.dispatch(
                  modifyMetaData({
                    nameSpace: ns,
                    controlModification: {
                      type: 'INSERT_CONTROL',
                      target: targetKey,
                      position: 'before',
                      controlType,
                      key: newKey,
                      label: newLabel,
                      colsize: newColsize ?? 2
                    }
                  })
                )
                // Show a small waiting overlay until vid changes
                openMetaUpdateWaiter({
                  openModal: this.openModal,
                  closeModal: this.closeModal,
                  nameSpace: ns,
                  initialVid,
                  message: `Adding ${newLabel || controlType}…`,
                  highlightKey: newKey,
                  width: 32,
                  height: 18
                })
                // Optional: auto-open property editor per drag payload
                if (jsonPayload?.openEditor === true) {
                  this.openModal({
                    component: (
                      <PropertyEditorModal
                        formObject={this.props.formObject}
                        nameSpace={this.props.formObject?.nameSpace}
                        closeModal={this.closeModal}
                        prop={{ key: newKey, type: controlType }}
                        isNewProp={true}
                      />
                    ),
                    width: 95,
                    height: 90
                  })
                }
              }}
              onCancel={() => this.closeModal()}
            />
          ),
          width: 80,
          height: 80
        })
      } else {
        // try to read internal json first to get controlType
        let internal = null
        try {
          const data2 = e.dataTransfer.getData('application/json')
          if (data2) internal = JSON.parse(data2)
        } catch {}
        const droppedKey = e.dataTransfer.getData('text/plain')
        try {
          console.log('[DND Drop]', {
            dropAction: 'move',
            itemKey: droppedKey || internal?.key || null,
            targetKey: this.props.prop.key,
            position: 'left',
            controlType: internal?.controlType || undefined
          })
          if (droppedKey) {
            this.props.dispatch(
              modifyMetaData({
                nameSpace: this.props.formObject?.nameSpace,
                controlModification: {
                  type: 'MOVE_CONTROL',
                  target: this.props.prop.key,
                  subject: droppedKey,
                  position: 'before',
                  prop: {}
                }
              })
            )
            const ns = this.props.formObject?.nameSpace
            const initialVid = this.props?.metaDataVid
            openMetaUpdateWaiter({
              openModal: this.openModal,
              closeModal: this.closeModal,
              nameSpace: ns,
              initialVid,
              message: 'Reordering…',
              highlightKey: droppedKey,
              width: 28,
              height: 16
            })
          }
        } catch {}
      }
      this.setState({ isDraggedOverLeft: false })
      //this.mockEdit({ position: 'before', targetKey: this.props.prop.key, movingKey: droppedKey })
    }

    handleDropRight = e => {
      e.preventDefault()
      // Prefer DevInspector JSON payload when present
      let jsonPayload = null
      try {
        const data = e.dataTransfer.getData('application/json')
        if (data) jsonPayload = JSON.parse(data)
      } catch {}
      if (jsonPayload?.type === 'DRAGGABLE_CONTROL') {
        try {
          console.log('[DND Drop]', {
            dropAction: 'new',
            itemKey: jsonPayload.id || jsonPayload.key || jsonPayload.controlType || 'unknown',
            targetKey: this.props.prop.key,
            position: 'right',
            controlType: jsonPayload.controlType
          })
        } catch {}
        // Prompt for unique field key then insert after target
        const targetKey = this.props.prop.key
        const controlType = jsonPayload.controlType
        const existingKeys = this.props?.metaDataKeys || []
        const initialKey = `${(controlType || 'field').toLowerCase()}_${Date.now().toString().slice(-5)}`
        this.openModal({
          component: (
            <FieldKeyPrompt
              initialKey={initialKey}
              initialLabel={jsonPayload?.label}
              existingKeys={existingKeys}
              controlType={controlType}
              initialColsize={jsonPayload?.defaultColsize ?? undefined}
              onConfirm={(newKey, newLabel, newColsize) => {
                this.closeModal()
                const ns = this.props.formObject?.nameSpace
                const initialVid = this.props?.metaDataVid
                this.props.dispatch(
                  modifyMetaData({
                    nameSpace: ns,
                    controlModification: {
                      type: 'INSERT_CONTROL',
                      target: targetKey,
                      position: 'after',
                      controlType,
                      key: newKey,
                      label: newLabel,
                      colsize: newColsize ?? 2
                    }
                  })
                )
                openMetaUpdateWaiter({
                  openModal: this.openModal,
                  closeModal: this.closeModal,
                  nameSpace: ns,
                  initialVid,
                  message: `Adding ${newLabel || controlType}…`,
                  highlightKey: newKey,
                  width: 32,
                  height: 18
                })
                if (jsonPayload?.openEditor === true) {
                  this.openModal({
                    component: (
                      <PropertyEditorModal
                        formObject={this.props.formObject}
                        nameSpace={this.props.formObject?.nameSpace}
                        closeModal={this.closeModal}
                        prop={{ key: newKey, type: controlType }}
                        isNewProp={true}
                      />
                    ),
                    width: 95,
                    height: 90
                  })
                }
              }}
              onCancel={() => this.closeModal()}
            />
          ),
          width: 80,
          height: 80
        })
      } else {
        let internal = null
        try {
          const data2 = e.dataTransfer.getData('application/json')
          if (data2) internal = JSON.parse(data2)
        } catch {}
        const droppedKey = e.dataTransfer.getData('text/plain')
        try {
          console.log('[DND Drop]', {
            dropAction: 'move',
            itemKey: droppedKey || internal?.key || null,
            targetKey: this.props.prop.key,
            position: 'right',
            controlType: internal?.controlType || undefined
          })
          if (droppedKey) {
            this.props.dispatch(
              modifyMetaData({
                nameSpace: this.props.formObject?.nameSpace,
                controlModification: {
                  type: 'MOVE_CONTROL',
                  target: this.props.prop.key,
                  subject: droppedKey,
                  position: 'after',
                  prop: {}
                }
              })
            )
            const ns = this.props.formObject?.nameSpace
            const initialVid = this.props?.metaDataVid
            openMetaUpdateWaiter({
              openModal: this.openModal,
              closeModal: this.closeModal,
              nameSpace: ns,
              initialVid,
              message: 'Reordering…',
              highlightKey: droppedKey,
              width: 28,
              height: 16
            })
          }
        } catch {}
      }
      this.setState({ isDraggedOverRight: false })
      //this.mockEdit({ position: 'after', targetKey: this.props.prop.key, movingKey: droppedKey })
    }

    mapStyleToSx = style => theme => {
      const sx = {}
      // Apply read-only visual style for explicit readonly or computed text templates
      const isReadonly = this.props.prop?.readonly === true || Boolean(this.props.prop?.textTemplate)

      const allowClicksWhenReadonly =
        // Opt-out flag can be provided by the wrapped component (static) or via props/prop config
        (typeof WrappedComponent !== 'undefined' && WrappedComponent?.allowClicksWhenReadonly === true) ||
        this.props?.allowClicksWhenReadonly === true ||
        this.props?.prop?.allowClicksWhenReadonly === true

      if (isReadonly) {
        // Preserve visual cue but optionally allow pointer events for components that should still be clickable (e.g., file open)
        if (!allowClicksWhenReadonly) {
          sx['pointerEvents'] = 'none'
          sx['cursor'] = 'not-allowed'
        } else {
          sx['cursor'] = 'default'
        }
        sx.backgroundColor = alpha(theme.palette['primary']['main'], 0.2)
      }

      if (this.props.prop.type === 'CALCSIMPLE') {
        sx['pointerEvents'] = 'none'
        sx['cursor'] = 'not-allowed'
        sx.backgroundColor = alpha(theme.palette['primary']['main'], 0.5)
      }

      if (style.backgroundColor) {
        let baseColor = style.backgroundColor
        if (baseColor.includes('.')) {
          const [paletteKey, shade] = baseColor.split('.')
          baseColor = theme.palette[paletteKey][shade]
        }
        sx.backgroundColor = style.backgroundColorOpacity ? alpha(baseColor, style.backgroundColorOpacity) : baseColor
      }
      if (style.color) sx.color = style.color
      if (style.fontWeight) sx.fontWeight = style.fontWeight
      if (style.textAlign) sx.textAlign = style.textAlign
      if (style.fontSize) sx.fontSize = style.fontSize
      if (style.margin) sx.margin = style.margin
      if (style.marginTop) sx.marginTop = style.marginTop
      if (style.marginBottom) sx.marginBottom = style.marginBottom
      if (style.fieldSizing) sx['field-sizing'] = 'content' //for input text areas
      sx.padding = style.padding ?? '4px'

      return sx
    }

    render() {
      const { prop, canUpdate, formObject, devMode, isVisible } = this.props
      const { inputValue } = this.state
      const style = prop?.style || {}
      const { contextMenu } = this.state

      // Ensure tooltips appear above high-z overlays/windows (match WindowBar config)
      const toolTipSlot = {
        popper: {
          sx: { zIndex: 9999999999 },
          modifiers: [
            {
              name: 'offset',
              options: { offset: [0, -10] }
            }
          ]
        }
      }

      // Unified style for devMode action IconButtons (circular + strong hover feedback)
      const devIconButtonSx = {
        width: 25,
        height: 25,
        p: 0,
        color: 'primary.dark',
        borderRadius: '50%',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
        '&:hover': {
          backgroundColor: 'rgba(0,0,0,0.72)',
          color: '#D0D3D7'
        }
      }
      // Unified icon size for devMode action icons
      const devIconFontSize = 15
      // Shared background color used for dev drag handle hover and dev action stack (solid, light)
      const devHandleHoverBg = '#E3F2FD'
      // Slightly darker blue for direct handle hover emphasis
      const devHandleHoverBgDark = 'rgba(25,118,210,0.12)'
      // Stronger emphasis backgrounds
      const devHandleHoverBgDarker = 'rgba(25,118,210,0.16)'
      const devHandleHoverBgDarkest = 'rgba(25,118,210,0.24)'
      const outlineColorBase = 'rgba(25,118,210,0.6)'
      const outlineColorHover = 'rgba(25,118,210,0.85)'
      const outlineColorDragging = 'rgba(25,118,210,1)'

      const handleOpenWindowEdit = () => {
        try {
          if (formObject) {
            //console.log(`HOC handleOpenWindowEdit`, formObject, prop)
            const targetObId = formObject[prop?.lookup?.key ?? prop?.lookup?.key ?? prop.key]
            // console.log(`HOC targetObId`, targetObId)
            if (targetObId) {
              this.props.dispatch(
                openWindow({ obId: targetObId, props: { propkey: prop.key, nameSpace: formObject.nameSpace } })
              )
            }
            // this.props.dispatch(
            //   openWindow({ obId: formObject[prop?.lookup?.key ?? prop?.lookup?.key ?? prop.key ], props: { propkey: prop.key } })
            // )
          }
        } catch (error) {
          console.error(`Error in handleOpenWindowEdit`, error.message)
        }
      }

      const handleOpenModal = () => {
        this.openModal({
          component: (
            <DevEditGuard owner={this.getHoverOwnerId()}>
              <PropertyEditorModal
                formObject={formObject}
                nameSpace={formObject.nameSpace}
                closeModal={this.closeModal}
                prop={prop}
              />
            </DevEditGuard>
          ),
          width: 95,
          height: 90
        })
      }

      const handleOpenAddModal = () => {
        // Repurpose plus icon to delete the control with confirmation
        const ns = this.props.formObject?.nameSpace
        const initialVid = this.props?.metaDataVid
        const controlKey = this.props.prop?.key
        this.openModal({
          component: (
            <DevEditGuard owner={this.getHoverOwnerId()}>
              <MuiBox sx={{ p: 2 }}>
                <MuiTypography variant='h6' sx={{ mb: 1 }}>
                  Delete control
                </MuiTypography>
                <MuiTypography variant='body2' sx={{ mb: 2 }}>
                  Are you sure you want to delete “{prop?.label || controlKey}” ({controlKey})?
                </MuiTypography>
                <MuiStack direction='row' spacing={1} justifyContent='flex-end'>
                  <MuiButton onClick={() => this.closeModal()}>Cancel</MuiButton>
                  <MuiButton
                    variant='contained'
                    color='error'
                    onClick={() => {
                      this.closeModal()
                      this.props.dispatch(
                        modifyMetaData({
                          nameSpace: ns,
                          controlModification: { type: 'DELETE_CONTROL', subject: controlKey }
                        })
                      )
                      openMetaUpdateWaiter({
                        openModal: this.openModal,
                        closeModal: this.closeModal,
                        nameSpace: ns,
                        initialVid,
                        message: 'Deleting control…',
                        highlightKey: controlKey,
                        width: 30,
                        height: 16
                      })
                    }}
                  >
                    Delete
                  </MuiButton>
                </MuiStack>
              </MuiBox>
            </DevEditGuard>
          ),
          width: 48,
          height: 28
        })
      }

      const handleWebSearch = () => {
        const searchValue = formObject[prop.key]
        if (searchValue) {
          const query = encodeURIComponent(searchValue)
          if (query) {
            window.open(`https://www.google.com/search?q=${query}`, '_blank', 'noopener,noreferrer')
          }
        }
      }

      const handleOpenWeb = () => {
        if (prop.openWeb && prop.openWeb.pattern) {
          let url = prop.openWeb.pattern.replace(/\$\{([^}]+)\}/g, (_, key) => {
            return encodeURIComponent(formObject[key] ?? '')
          })
          if (url && !url.match(/\$\{.+\}/)) {
            window.open(url, '_blank', 'noopener,noreferrer')
          }
        }
      }

      const handleOpenMaps = () => {
        if (prop.openMap) {
          let search = formObject[prop.key]
          let url = 'https://www.google.com/maps/dir/'
          if (prop?.openMap?.pattern) {
            search = prop.openMap.pattern.replace(/\$\{([^}]+)\}/g, (_, key) => {
              return encodeURIComponent(formObject[key] ?? '')
            })
          }
          url = `${url}${search}`
          window.open(url, '_blank', 'noopener,noreferrer')
        }
      }

      const handleFocusClick = async () => {
        try {
          const focusSpec = prop?.focusOnClick
          if (!focusSpec) return
          // Allow either a string path or an object with { tabControlKey, tabKey, controlKey }
          if (typeof focusSpec === 'string') {
            const prefix = this.props?.winId ? `win:${this.props.winId}` : `ob:${formObject?.obId}`

            const path =
              focusSpec.startsWith('ob:') || focusSpec.startsWith('win:') ? focusSpec : `${prefix}/${focusSpec}`

            // Derive the controlKey being targeted for logging
            const controlKeyDebug = path
              .split('/')
              .filter(seg => seg && !seg.startsWith('tab:') && !seg.startsWith('ob:') && !seg.startsWith('win:'))
              .pop()
            console.log('[FocusClick]', {
              winId: this.props?.winId,
              obId: formObject?.obId,
              controlKey: controlKeyDebug,
              path
            })
            await focusControl(path)
          } else if (typeof focusSpec === 'object') {
            const { tabControlKey, tabKey, controlKey } = focusSpec
            const core = tabControlKey && tabKey ? `tab:${tabControlKey}=${tabKey}/${controlKey}` : controlKey
            const prefix = this.props?.winId ? `win:${this.props.winId}` : `ob:${formObject?.obId}`
            const path = `${prefix}/${core}`
            console.log('[FocusClick]', {
              winId: this.props?.winId,
              obId: formObject?.obId,
              controlKey,
              path
            })
            await focusControl(path)
          }
        } catch (e) {
          console.warn('Focus click failed', e)
        }
      }

      const editProperty = () => {
        if (this.props.winId)
          this.props.dispatch(
            emitApplicationEvent({
              message: 'Edit property definition',
              target: `TemplateDesigner//${this.props.winId}`,
              data: this.props.prop.key
            })
          )
        this.handleCloseContextMenu()
      }

      return (
        <div
          ref={this.containerRef}
          data-ob-id={formObject?.obId}
          data-win-id={this.props?.winId}
          data-control-key={prop?.key}
          // Container is not draggable; label acts as the only drag handle
          draggable={false}
          onDragStart={null}
          onMouseEnter={this.handleMouseEnter}
          onMouseLeave={this.handleMouseLeave}
          onMouseDown={this.handleClick}
          onContextMenu={this.handleContextMenu} // Attach the context menu event
          style={{
            display: 'flex',
            alignItems: 'center',
            width: '100%',
            position: 'relative',
            opacity: devMode && isVisible === false ? 0.5 : 1 // Make semi-transparent if devMode is true
          }}
        >
          {/* micro grab handle removed for consistency */}
          {devMode &&
            !(__s48DevEditingActive || (typeof window !== 'undefined' && window.__s48DevEditingActive)) &&
            (this.state.isDragging ||
              (typeof window !== 'undefined' &&
                window.devInspectorDrag?.active &&
                (window.devInspectorDrag?.isLayout === false || window.devInspectorDrag?.isHybrid === true))) && (
              <>
                {/* Show both zones: left (before) and right (after) */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    width: 20,
                    height: '100%',
                    background: this.state.isDraggedOverLeft ? 'rgba(0, 200, 100, 0.3)' : 'rgba(25, 118, 210, 0.18)',
                    border: `1px dashed ${
                      this.state.isDraggedOverLeft ? 'rgba(0, 200, 100, 0.6)' : 'rgba(25, 118, 210, 0.35)'
                    }`,
                    zIndex: 4100,
                    cursor: 'col-resize'
                  }}
                  onDragOver={this.handleDragOverLeft}
                  onDragLeave={this.handleDragLeaveLeft}
                  onDrop={this.handleDropLeft}
                />
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    width: 20,
                    height: '100%',
                    background: this.state.isDraggedOverRight ? 'rgba(0, 200, 100, 0.3)' : 'rgba(25, 118, 210, 0.18)',
                    border: `1px dashed ${
                      this.state.isDraggedOverRight ? 'rgba(0, 200, 100, 0.6)' : 'rgba(25, 118, 210, 0.35)'
                    }`,
                    zIndex: 4100,
                    cursor: 'col-resize'
                  }}
                  onDragOver={this.handleDragOverRight}
                  onDragLeave={this.handleDragLeaveRight}
                  onDrop={this.handleDropRight}
                />
              </>
            )}
          <ErrorBoundary prop={prop}>
            <FormControl
              error={this.hasError()}
              fullWidth
              sx={[
                this.mapStyleToSx(style),
                devMode && this.state.isHovered ? { backgroundColor: devHandleHoverBg } : null,
                this.props?.prop?.highlight === true
                  ? {
                      boxShadow: theme =>
                        `0 0 0 2px ${theme.palette.warning.main} inset, 0 0 4px ${theme.palette.warning.light}`,
                      borderRadius: 1,
                      position: 'relative',
                      '&:after': {
                        content: '""',
                        position: 'absolute',
                        inset: 0,
                        pointerEvents: 'none',
                        borderRadius: 4,
                        boxShadow: theme => `0 0 0 1px ${theme.palette.warning.dark}`
                      }
                    }
                  : null
              ]}
            >
              <WrappedComponent
                {...this.props}
                key={`inpt-${prop.key}-${formObject.vid}`}
                value={
                  this.props?.devMode && (inputValue === '' || inputValue === undefined || inputValue === null)
                    ? ' '
                    : inputValue ?? ''
                }
                // Hint for MUI TextField-like components to keep label floated in dev mode
                InputLabelProps={this.props?.devMode ? { shrink: true } : undefined}
                handleOpenWindowEdit={handleOpenWindowEdit}
                onChange={e => this.handleInputChange(prop.key, e.target.value, {})}
                label={
                  <span
                    data-dnd-handle={devMode ? 'true' : undefined}
                    draggable={devMode}
                    onDragStart={devMode ? this.handleDragStart : undefined}
                    onMouseEnter={() => this.setState({ isHandleHovered: true })}
                    onMouseLeave={() => this.setState({ isHandleHovered: false })}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      cursor: devMode ? 'grab' : 'default',
                      pointerEvents: 'auto',
                      userSelect: 'none',
                      // subtle handle visuals in dev mode
                      padding: devMode ? '1px 4px' : undefined,
                      borderRadius: devMode ? 4 : undefined,
                      // On overall control rollover, show a dotted outline to indicate interactivity (no layout shift)
                      outline:
                        devMode && (this.state.isHovered || this.state.isHandleHovered)
                          ? `1px dotted ${
                              this.state.isHandleHovered
                                ? this.state.isDragging
                                  ? outlineColorDragging
                                  : outlineColorHover
                                : outlineColorBase
                            }`
                          : undefined,
                      outlineOffset:
                        devMode && (this.state.isHovered || this.state.isHandleHovered) ? '-1px' : undefined,
                      // Background emphasis: subtle on control rollover, darker on handle hover, darkest while dragging
                      background: devMode
                        ? this.state.isHandleHovered
                          ? this.state.isDragging
                            ? devHandleHoverBgDarkest
                            : devHandleHoverBgDarker
                          : this.state.isHovered
                          ? 'rgba(25,118,210,0.06)'
                          : undefined
                        : undefined
                    }}
                    title={devMode ? 'Drag to reorder or insert (handle)' : undefined}
                  >
                    {isVisible === false ? (
                      <Icon
                        icon='gridicons:not-visible'
                        fontSize={'15'}
                        style={{ marginRight: '2px', marginTop: '-3px', verticalAlign: 'middle' }}
                      />
                    ) : null}
                    {this.hasError() ? (
                      <Icon
                        icon='bxs:error'
                        fontSize={'15'}
                        style={{ marginRight: '2px', marginTop: '-3px', verticalAlign: 'middle' }}
                      />
                    ) : (
                      '> '
                    )}
                    {/* no extra icon on the label handle */}
                    {`${prop?.label ?? prop.key} `}
                    {canUpdate === false || prop?.readonly === true || Boolean(prop?.textTemplate) ? (
                      <Tooltip title='Read only' slotProps={toolTipSlot}>
                        <Icon
                          icon='material-symbols:lock-outline'
                          fontSize={'15'}
                          style={{ marginTop: '-5px', verticalAlign: 'middle' }}
                        />
                      </Tooltip>
                    ) : null}
                    {prop?.type && prop.type.indexOf('CALC') > -1 ? (
                      <Tooltip title='Calculated field' slotProps={toolTipSlot}>
                        <Icon
                          icon='solar:calculator-linear'
                          fontSize={'17'}
                          style={{ marginTop: '-4px', verticalAlign: 'middle' }}
                        />
                      </Tooltip>
                    ) : null}
                    {prop?.type && prop.type.indexOf('OBJ') === 0 ? (
                      <Tooltip title='Object reference field' slotProps={toolTipSlot}>
                        <Icon
                          icon='flowbite:link-outline'
                          fontSize={'17'}
                          style={{ marginTop: '-4px', verticalAlign: 'middle' }}
                        />
                      </Tooltip>
                    ) : null}
                    {devMode === true && ` // key: ${prop.key}`}
                  </span>
                }
                setProperty={this.handleInputChange} //for other custom components
                onFocus={this.handleFocus}
                onClick={this.handleClick}
                hasError={this.hasError}
                errorStyle={this.errorStyle()}
                getPropValidationState={this.getPropValidationState}
                //defaultValue={this.state.defaultValue}
              />
            </FormControl>

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                alignSelf: 'center',
                // Lower icons to align with text baseline
                transform: 'translateY(6px)'
              }}
            >
              {(prop?.infotext || prop?.info) && this.state.isHovered ? (
                <Tooltip title={prop?.infotext ?? prop?.info} placement='top' slotProps={toolTipSlot}>
                  <IconButton color='primary' size='small' sx={{ mt: 0 }}>
                    <Icon icon='clarity:info-solid' />
                  </IconButton>
                </Tooltip>
              ) : null}
              {this.props.formObject[prop.key] && (prop?.webSearch || prop?.websearch) && !prop.openWeb ? (
                <Tooltip title={'Search web'} placement='top' slotProps={toolTipSlot}>
                  <IconButton color='primary' size='small' sx={{ mt: 0 }} onClick={handleWebSearch}>
                    <Icon icon='lineicons:www-cursor' />
                  </IconButton>
                </Tooltip>
              ) : null}

              {this.props.formObject[prop.key] && prop.openWeb ? (
                <Tooltip title={prop?.openWeb?.toolTip ?? 'Open web page'} placement='top' slotProps={toolTipSlot}>
                  <IconButton color='primary' size='small' sx={{ mt: 0 }} onClick={handleOpenWeb}>
                    <Icon icon={prop?.openWeb?.icon ?? 'humbleicons:url'} />
                  </IconButton>
                </Tooltip>
              ) : null}

              {this.props.formObject[prop.key] && prop.openMap ? (
                <Tooltip title={'Open map'} placement='top' slotProps={toolTipSlot}>
                  <IconButton color='primary' size='small' sx={{ mt: 0 }} onClick={handleOpenMaps}>
                    <Icon icon='lets-icons:map' />
                  </IconButton>
                </Tooltip>
              ) : null}

              {/* Focus icon only for consistency */}
              {prop?.focusOnClick ? (
                <Tooltip title={'Focus target field'} placement='top' slotProps={toolTipSlot}>
                  <IconButton color='primary' size='small' sx={{ mt: 0 }} onClick={handleFocusClick}>
                    <Icon icon='iconoir:input-field' />
                  </IconButton>
                </Tooltip>
              ) : null}
            </Box>

            {devMode === true && this.state.isHovered ? (
              // DEVMODE ICON BUTTONS
              <Stack
                direction='row'
                alignItems='center'
                spacing={2}
                sx={{
                  position: 'absolute',
                  left: 0,
                  bottom: '-20px', // a bit higher and overlaid so it doesn't push layout
                  transform: 'none',
                  zIndex: 4101,
                  px: 0.8,
                  py: 0.4,
                  backgroundColor: devHandleHoverBg,
                  borderRadius: '0px'
                  //boxShadow: '0 0 0 1px rgba(0,0,0,0.06)'
                }}
              >
                {/* Edit columns for ListGridControl */}
                {prop?.type === 'LISTGRID' ? (
                  <Tooltip title='Edit columns' placement='bottom' slotProps={toolTipSlot}>
                    <IconButton
                      color='primary'
                      size='small'
                      sx={devIconButtonSx}
                      onClick={() => {
                        const ns = this.props.formObject?.nameSpace
                        const initialVid = this.props?.metaDataVid
                        const controlKey = this.props?.prop?.key
                        const existingCols =
                          (Array.isArray(this.props?.prop?.list?.colums)
                            ? this.props?.prop?.list?.colums
                            : this.props?.prop?.list?.columns) || []
                        const libraryKeys = Object.keys(columnLib?.columnLibrary || {})

                        const onSaveColumns = ({ columns }) => {
                          this.closeModal()
                          // Persist list.columns update on the control
                          const nextList = Object.assign({}, this.props?.prop?.list, { columns })
                          this.props.dispatch(
                            modifyMetaData({
                              nameSpace: ns,
                              controlModification: {
                                type: 'UPDATE_CONTROL',
                                subject: controlKey,
                                data: { list: nextList }
                              }
                            })
                          )
                          openMetaUpdateWaiter({
                            openModal: this.openModal,
                            closeModal: this.closeModal,
                            nameSpace: ns,
                            initialVid,
                            message: 'Updating columns…',
                            highlightKey: controlKey,
                            timeoutMs: 12000
                          })
                        }

                        this.openModal({
                          component: (
                            <DevEditGuard owner={`listgrid:${controlKey}`}>
                              <ColumnDefinitionEditorDialog
                                initialKey={'columns'}
                                initialColumns={existingCols}
                                libraryKeys={libraryKeys}
                                onCancel={this.closeModal}
                                onSave={onSaveColumns}
                              />
                            </DevEditGuard>
                          ),
                          width: 70,
                          height: 70,
                          maxWidthPx: 1100,
                          maxHeightPx: 700,
                          zIndex: 'top'
                        })
                      }}
                    >
                      <Icon icon='mdi:table-edit' fontSize='16' />
                    </IconButton>
                  </Tooltip>
                ) : null}
                {/* Rename label quick action (first) */}
                <Tooltip title='Edit label' placement='bottom' slotProps={toolTipSlot}>
                  <IconButton
                    color='primary'
                    size='small'
                    sx={devIconButtonSx}
                    onClick={() => {
                      const currentLabel = this.props?.prop?.label || ''
                      const ns = this.props.formObject?.nameSpace
                      const initialVid = this.props?.metaDataVid
                      const controlKey = this.props?.prop?.key

                      const RenameLabelDialog = () => {
                        const [val, setVal] = React.useState(currentLabel)
                        return (
                          <MuiBox sx={{ p: 2, minWidth: 320 }}>
                            <MuiTypography variant='h6' sx={{ mb: 1 }}>
                              Edit label
                            </MuiTypography>
                            <MuiTypography variant='caption' sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
                              Field: {controlKey}
                            </MuiTypography>
                            <MuiTextField
                              autoFocus
                              fullWidth
                              label='Label'
                              value={val}
                              onChange={e => setVal(e.target.value)}
                              variant='standard'
                            />
                            <MuiStack direction='row' spacing={1} justifyContent='flex-end' sx={{ mt: 2 }}>
                              <MuiButton size='small' onClick={() => this.closeModal()}>
                                Cancel
                              </MuiButton>
                              <MuiButton
                                size='small'
                                variant='contained'
                                onClick={() => {
                                  this.closeModal()
                                  // Persist label update
                                  this.props.dispatch(
                                    modifyMetaData({
                                      nameSpace: ns,
                                      controlModification: {
                                        type: 'UPDATE_CONTROL',
                                        subject: controlKey,
                                        data: { label: val }
                                      }
                                    })
                                  )
                                  openMetaUpdateWaiter({
                                    openModal: this.openModal,
                                    closeModal: this.closeModal,
                                    nameSpace: ns,
                                    initialVid,
                                    message: 'Updating label…',
                                    highlightKey: controlKey,
                                    width: 30,
                                    height: 16
                                  })
                                }}
                              >
                                Save
                              </MuiButton>
                            </MuiStack>
                          </MuiBox>
                        )
                      }

                      this.openModal({
                        component: (
                          <DevEditGuard owner={this.getHoverOwnerId()}>
                            <RenameLabelDialog />
                          </DevEditGuard>
                        ),
                        width: 44,
                        height: 28
                      })
                    }}
                  >
                    <Icon icon='ix:label' fontSize={`${devIconFontSize}px`} />
                  </IconButton>
                </Tooltip>
                {/* Width quick action (second) */}
                <Tooltip title='Set width' placement='bottom' slotProps={toolTipSlot}>
                  <IconButton
                    color='primary'
                    size='small'
                    sx={devIconButtonSx}
                    onClick={() => {
                      const ns = this.props.formObject?.nameSpace
                      const initialVid = this.props?.metaDataVid
                      const controlKey = this.props?.prop?.key
                      const currentCols = this.props?.prop?.colsize ?? 12

                      const WidthDialog = () => {
                        const [val, setVal] = React.useState(currentCols)
                        const marks = Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: String(i + 1) }))
                        return (
                          <MuiBox sx={{ p: 2, minWidth: 320 }}>
                            <MuiTypography variant='h6' sx={{ mb: 1 }}>
                              Set field width
                            </MuiTypography>
                            <MuiTypography variant='caption' sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
                              Columns: {val} / 12
                            </MuiTypography>
                            <MuiSlider
                              value={val}
                              onChange={(_e, newVal) => setVal(newVal)}
                              min={1}
                              max={12}
                              step={1}
                              marks={marks}
                              valueLabelDisplay='auto'
                            />
                            <MuiStack direction='row' spacing={1} justifyContent='flex-end' sx={{ mt: 2 }}>
                              <MuiButton size='small' onClick={() => this.closeModal()}>
                                Cancel
                              </MuiButton>
                              <MuiButton
                                size='small'
                                variant='contained'
                                onClick={() => {
                                  this.closeModal()
                                  // Persist colsize update
                                  this.props.dispatch(
                                    modifyMetaData({
                                      nameSpace: ns,
                                      controlModification: {
                                        type: 'UPDATE_CONTROL',
                                        subject: controlKey,
                                        data: { colsize: val }
                                      }
                                    })
                                  )
                                  openMetaUpdateWaiter({
                                    openModal: this.openModal,
                                    closeModal: this.closeModal,
                                    nameSpace: ns,
                                    initialVid,
                                    message: 'Updating width…',
                                    highlightKey: controlKey,
                                    width: 30,
                                    height: 16
                                  })
                                }}
                              >
                                Save
                              </MuiButton>
                            </MuiStack>
                          </MuiBox>
                        )
                      }
                      this.openModal({
                        component: (
                          <DevEditGuard owner={this.getHoverOwnerId()}>
                            <WidthDialog />
                          </DevEditGuard>
                        ),
                        width: 48,
                        height: 32
                      })
                    }}
                  >
                    <Icon icon='material-symbols:fit-page-width-outline' fontSize={`${devIconFontSize}px`} />
                  </IconButton>
                </Tooltip>
                {/* Edit validations (third) */}
                <Tooltip title='Edit validations' placement='bottom' slotProps={toolTipSlot}>
                  <IconButton
                    color='primary'
                    size='small'
                    sx={devIconButtonSx}
                    onClick={() => {
                      const ns = this.props.formObject?.nameSpace
                      const initialVid = this.props?.metaDataVid
                      const controlKey = this.props?.prop?.key
                      const currentValidation = this.props?.prop?.validation || {}

                      const ValidationDialog = () => {
                        const [val, setVal] = React.useState(currentValidation)
                        return (
                          <MuiBox sx={{ p: 2, minWidth: 520, maxWidth: 920, maxHeight: '72vh', overflow: 'auto' }}>
                            <MuiTypography variant='h6' sx={{ mb: 1 }}>
                              Edit validations
                            </MuiTypography>
                            <PropertyValidations
                              propData={{ validation: val || {} }}
                              handleValidationChange={newValidation => setVal(newValidation)}
                            />
                            <MuiStack direction='row' spacing={1} justifyContent='flex-end' sx={{ mt: 2 }}>
                              <MuiButton size='small' onClick={() => this.closeModal()}>
                                Cancel
                              </MuiButton>
                              <MuiButton
                                size='small'
                                variant='contained'
                                onClick={() => {
                                  this.closeModal()
                                  // Persist validation update
                                  this.props.dispatch(
                                    modifyMetaData({
                                      nameSpace: ns,
                                      controlModification: {
                                        type: 'UPDATE_CONTROL',
                                        subject: controlKey,
                                        data: { validation: val || {} }
                                      }
                                    })
                                  )
                                  openMetaUpdateWaiter({
                                    openModal: this.openModal,
                                    closeModal: this.closeModal,
                                    nameSpace: ns,
                                    initialVid,
                                    message: 'Updating validations…',
                                    highlightKey: controlKey,
                                    width: 32,
                                    height: 16
                                  })
                                }}
                              >
                                Save
                              </MuiButton>
                            </MuiStack>
                          </MuiBox>
                        )
                      }

                      this.openModal({
                        component: (
                          <DevEditGuard owner={this.getHoverOwnerId()}>
                            <ValidationDialog />
                          </DevEditGuard>
                        ),
                        width: 68,
                        height: 72
                      })
                    }}
                  >
                    <Icon icon='mdi:form-textbox-lock' fontSize={`${devIconFontSize}px`} />
                  </IconButton>
                </Tooltip>
                <Tooltip title='Advanced edit' placement='bottom' slotProps={toolTipSlot}>
                  <IconButton color='primary' size='small' sx={devIconButtonSx} onClick={handleOpenModal}>
                    <Icon icon='akar-icons:edit' fontSize={`${devIconFontSize}px`} />
                  </IconButton>
                </Tooltip>
                <Tooltip title='Delete' placement='bottom' slotProps={toolTipSlot}>
                  <IconButton color='primary' size='small' sx={devIconButtonSx} onClick={handleOpenAddModal}>
                    <Icon icon='akar-icons:trash-can' fontSize={`${devIconFontSize}px`} />
                  </IconButton>
                </Tooltip>
              </Stack>
            ) : null}
          </ErrorBoundary>
        </div>
      )
    }
  }

  const mapStateToProps = (state, ownProps) => {
    const obId = ownProps.formObject?.obId
    const ns = ownProps.formObject?.nameSpace?.split('>>')[0]
    const md = state.metadata?.metaData?.[ns]
    let propsVal = md?.properties
    try {
      if (typeof propsVal === 'string') propsVal = JSON.parse(propsVal)
    } catch {}
    const keys = []
    // Capture parent and index context for the current control
    const targetKey = ownProps?.prop?.key
    let parentForTarget = null
    let indexInParent = -1

    const walk = node => {
      if (!node) return
      if (Array.isArray(node)) {
        node.forEach(walk)
        return
      }
      if (node.key) keys.push(node.key)
      if (Array.isArray(node.controls)) {
        // scan children for parent capture
        node.controls.forEach((child, idx) => {
          if (child && child.key === targetKey && !parentForTarget) {
            parentForTarget = node
            indexInParent = idx
          }
          walk(child)
        })
      }
    }
    if (Array.isArray(propsVal)) walk(propsVal)
    else if (propsVal && Array.isArray(propsVal.controls)) walk(propsVal.controls)
    return {
      validation: state.objects.objectValidations[obId],
      metaDataKeys: keys,
      metaDataVid: md?.vid
      // showRightDropZone removed; we now always show both zones
    }
  }

  return connect(mapStateToProps)(InputBaseHOC)
}

export default inputBase
