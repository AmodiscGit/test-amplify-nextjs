// RichEditControl
// Uses draft-js + react-draft-wysiwyg for a rich text editing experience, following TextInputControl conventions.
// Value strategy:
//  - If incoming value is a JSON string containing a Draft raw object (has blocks + entityMap) it is used directly.
//  - Else if prop.html === true attempts to parse simple HTML via convertFromHTML.
//  - Else treats value as plain text.
//  - On change, by default persists Draft raw JSON string. If prop.plainText === true stores plain text only.
//  - If prop.html === true and prop.storeHtml === true attempts a light HTML export (very basic: wraps blocks in <p>).
// Template strategy (prop.textTemplate) mirrors TextInputControl: computed display (read-only) without persisting.
// SSR Safe: falls back to plain multiline TextField until client hydration.

import React from 'react'
import dynamic from 'next/dynamic'
import { EditorState, ContentState, convertToRaw, convertFromRaw, convertFromHTML } from 'draft-js'
import 'react-draft-wysiwyg/dist/react-draft-wysiwyg.css'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import inputBase from '../hocs/InputHOC'
import Icon from 'src/@core/components/icon'
import { parseTemplate } from 'src/s48/Utilities/templateStringParser'

// Dynamically import Editor to avoid SSR errors (window undefined)
const WysiwygEditor = dynamic(() => import('react-draft-wysiwyg').then(m => m.Editor), { ssr: false })

class RichEditControl extends React.PureComponent {
  constructor(props) {
    super(props)
    this.state = {
      editorState: this.buildEditorState(props.value, props.prop),
      lastValueProp: props.value,
      isDirty: false
    }
    this._saveTimer = null
  }

  // Merge rich text config: prefer nested prop.richText but fall back to legacy top-level flags for compatibility
  resolveRTConfig(prop) {
    const nested = prop?.richText || {}

    const merged = {
      html: nested.html !== undefined ? nested.html : prop?.html,
      storeHtml: nested.storeHtml !== undefined ? nested.storeHtml : prop?.storeHtml,
      plainText: nested.plainText !== undefined ? nested.plainText : prop?.plainText,
      escapeHtml: nested.escapeHtml !== undefined ? nested.escapeHtml : prop?.escapeHtml,
      debounceMs: nested.debounceMs !== undefined ? nested.debounceMs : prop?.debounceMs,
      richExport: nested.richExport !== undefined ? nested.richExport : prop?.richExport,
      height: nested.height !== undefined ? nested.height : prop?.height,
      toolbar: nested.toolbar !== undefined ? nested.toolbar : prop?.toolbar,
      toolbarConfig: nested.toolbarConfig !== undefined ? nested.toolbarConfig : prop?.toolbarConfig
    }
    return merged
  }

  // Basic HTML entity encoding / decoding to allow safe persistence of markup text
  encodeHtml(str) {
    if (typeof str !== 'string') return ''
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  decodeHtml(str) {
    if (typeof str !== 'string') return ''
    return str
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&')
  }

  static getDerivedStateFromProps(nextProps, prevState) {
    if (nextProps.value === prevState.lastValueProp) return null
    // If user is mid-edit (dirty) ignore external value changes to avoid cursor jump
    if (prevState.isDirty) return null
    // Rebuild only if underlying raw/plain content differs
    try {
      const instance = RichEditControl.prototype
      const incomingRaw = instance.normalizeExternalValue(nextProps.value, nextProps.prop)
      const currentRaw = instance.editorStateToPersistString(prevState.editorState, nextProps.prop)
      if (incomingRaw === currentRaw) {
        return { lastValueProp: nextProps.value }
      }
      return {
        editorState: instance.buildEditorState(nextProps.value, nextProps.prop),
        lastValueProp: nextProps.value
      }
    } catch {
      return null
    }
  }

  componentWillUnmount() {
    this.flushPendingSave()
  }

  safeParseJSON(str) {
    if (!str || typeof str !== 'string') return null
    try {
      const obj = JSON.parse(str)
      if (obj && obj.blocks && Array.isArray(obj.blocks)) return obj
    } catch (_) {
      return null
    }
    return null
  }

  buildEditorState(value, prop) {
    try {
      if (prop?.textTemplate) {
        // Template values are displayed read-only; compute below in render.
        return EditorState.createEmpty()
      }
      if (value == null || value === '') return EditorState.createEmpty()
      let workingVal = value
      const rt = this.resolveRTConfig(prop)
      // If HTML stored escaped, unescape before parsing
      if (rt.html === true && rt.storeHtml === true && /&lt;/.test(workingVal) && !/<[a-z][\s\S]*>/i.test(workingVal)) {
        workingVal = this.decodeHtml(workingVal)
      }
      // 1. Raw draft JSON
      const raw = this.safeParseJSON(workingVal)
      if (raw) return EditorState.createWithContent(convertFromRaw(raw))
      // 2. HTML (when flagged)
      if (rt.html === true && typeof workingVal === 'string' && /<\w+.*?>/.test(workingVal)) {
        const blocksFromHTML = convertFromHTML(workingVal)
        if (blocksFromHTML?.contentBlocks && blocksFromHTML.contentBlocks.length) {
          const contentState = ContentState.createFromBlockArray(blocksFromHTML.contentBlocks, blocksFromHTML.entityMap)
          return EditorState.createWithContent(contentState)
        }
      }
      // 3. Plain text fallback
      return EditorState.createWithContent(
        ContentState.createFromText(typeof workingVal === 'string' ? workingVal : String(workingVal))
      )
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('RichEditControl buildEditorState failed', e)
      return EditorState.createEmpty()
    }
  }

  exportHTMLBasic(content) {
    // Minimal HTML export (paragraphs only). Styling, entities, lists etc are not preserved.
    try {
      const raw = convertToRaw(content)
      return raw.blocks
        .map(b => {
          const text = (b.text || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
          return `<p>${text}</p>`
        })
        .join('')
    } catch (e) {
      return ''
    }
  }

  // Rich export with basic inline styles + lists so formatting changes persist
  exportHTMLRich(content) {
    try {
      const raw = convertToRaw(content)

      const encode = s =>
        (s || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;')

      const openTagsForStyles = styles => {
        const order = ['BOLD', 'ITALIC', 'UNDERLINE', 'CODE', 'MONOSPACE']
        let html = ''
        order.forEach(s => {
          if (styles.has(s)) {
            if (s === 'BOLD') html += '<strong>'
            else if (s === 'ITALIC') html += '<em>'
            else if (s === 'UNDERLINE') html += '<u>'
            else if (s === 'CODE' || s === 'MONOSPACE') html += '<code>'
          }
        })
        return html
      }

      const closeTagsForStyles = styles => {
        const order = ['BOLD', 'ITALIC', 'UNDERLINE', 'CODE', 'MONOSPACE']
        let html = ''
        // close in reverse order opened
        order
          .slice()
          .reverse()
          .forEach(s => {
            if (styles.has(s)) {
              if (s === 'BOLD') html += '</strong>'
              else if (s === 'ITALIC') html += '</em>'
              else if (s === 'UNDERLINE') html += '</u>'
              else if (s === 'CODE' || s === 'MONOSPACE') html += '</code>'
            }
          })
        return html
      }

      let htmlOut = ''
      let currentList = null // 'ul' | 'ol'

      const areStyleSetsEqual = (a, b) => {
        if (a === b) return true
        if (!a || !b) return false
        if (a.size !== b.size) return false
        for (const v of a) if (!b.has(v)) return false
        return true
      }

      const closeListIfOpen = () => {
        if (currentList) {
          htmlOut += currentList === 'ul' ? '</ul>' : '</ol>'
          currentList = null
        }
      }

      for (const block of raw.blocks) {
        const { type, text, inlineStyleRanges } = block
        // Build style map per character
        const length = text.length
        const charStyles = Array.from({ length }, () => new Set())
        for (const r of inlineStyleRanges || []) {
          for (let i = r.offset; i < r.offset + r.length && i < length; i++) {
            charStyles[i].add(r.style)
          }
        }
        // Collapse into runs
        let idx = 0
        let lineHTML = ''
        while (idx < length) {
          const styles = charStyles[idx]
          let j = idx + 1
          while (j < length) {
            if (areStyleSetsEqual(styles, charStyles[j])) j++
            else break
          }
          const segment = text.slice(idx, j)
          lineHTML += openTagsForStyles(styles) + encode(segment) + closeTagsForStyles(styles)
          idx = j
        }
        // Do not inject non-breaking spaces for empty lines; keep truly empty so blank content stays blank

        if (type === 'unordered-list-item' || type === 'ordered-list-item') {
          const desiredList = type === 'unordered-list-item' ? 'ul' : 'ol'
          if (currentList !== desiredList) {
            closeListIfOpen()
            currentList = desiredList
            htmlOut += currentList === 'ul' ? '<ul>' : '<ol>'
          }
          htmlOut += `<li>${lineHTML}</li>`
        } else {
          closeListIfOpen()
          // Map block types to semantic tags
          switch (type) {
            case 'header-one':
              htmlOut += `<h1>${lineHTML}</h1>`
              break
            case 'header-two':
              htmlOut += `<h2>${lineHTML}</h2>`
              break
            case 'header-three':
              htmlOut += `<h3>${lineHTML}</h3>`
              break
            case 'header-four':
              htmlOut += `<h4>${lineHTML}</h4>`
              break
            case 'header-five':
              htmlOut += `<h5>${lineHTML}</h5>`
              break
            case 'header-six':
              htmlOut += `<h6>${lineHTML}</h6>`
              break
            case 'blockquote':
              htmlOut += `<blockquote>${lineHTML}</blockquote>`
              break
            case 'code-block':
              htmlOut += `<pre><code>${lineHTML}</code></pre>`
              break
            default:
              htmlOut += `<p>${lineHTML}</p>`
          }
        }
      }
      closeListIfOpen()
      return htmlOut
    } catch (e) {
      return this.exportHTMLBasic(content)
    }
  }

  handleEditorChange = editorState => {
    // Immediate local update; debounce persistence
    this.setState({ editorState, isDirty: true }, () => this.scheduleSave())
  }

  // Convert editorState to the string we will persist (based on prop flags)
  editorStateToPersistString(editorState, prop) {
    try {
      const content = editorState.getCurrentContent()
      if (!content) return ''
      const rt = this.resolveRTConfig(prop)
      if (rt.plainText === true) return content.getPlainText('\n')
      if (rt.html === true && rt.storeHtml === true) {
        // If the content has no text at all, persist an empty string (avoid <p>&nbsp;</p>)
        if (typeof content.hasText === 'function' && !content.hasText()) return ''
        // Use rich export (includes inline styles + lists) unless explicitly disabled via richExport === false
        let html = rt.richExport === false ? this.exportHTMLBasic(content) : this.exportHTMLRich(content)
        // If export produced only whitespace/empty tags, treat as empty
        if (
          !html ||
          html
            .replace(/<[^>]*>/g, '')
            .replace(/&nbsp;/g, ' ')
            .trim() === ''
        )
          html = ''
        if (rt.escapeHtml !== false) html = this.encodeHtml(html)
        return html
      }
      return JSON.stringify(convertToRaw(content))
    } catch {
      return ''
    }
  }

  normalizeExternalValue(value, prop) {
    if (value == null) return ''
    const rt = this.resolveRTConfig(prop)
    if (rt.plainText === true) return String(value)
    if (rt.html === true && rt.storeHtml === true) return String(value)
    // For JSON raw objects fall back to stable string (remove whitespace)
    if (typeof value === 'string') return value.trim()
    return String(value)
  }

  flushPendingSave() {
    if (this._saveTimer) {
      clearTimeout(this._saveTimer)
      this._saveTimer = null
      this.persistNow()
    }
  }

  scheduleSave() {
    if (this._saveTimer) clearTimeout(this._saveTimer)
    const rt = this.resolveRTConfig(this.props.prop)
    const delay = typeof rt.debounceMs === 'number' ? rt.debounceMs : 600
    this._saveTimer = setTimeout(() => {
      this._saveTimer = null
      this.persistNow()
    }, delay)
  }

  persistNow() {
    try {
      const { prop, setProperty } = this.props
      const { editorState, isDirty } = this.state
      if (!isDirty) return
      const toStore = this.editorStateToPersistString(editorState, prop)
      // Avoid redundant store updates
      if (toStore === this.state.lastValueProp) {
        this.setState({ isDirty: false })
        return
      }
      setProperty(prop.key, toStore, prop)
      this.setState({ isDirty: false, lastValueProp: toStore })
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('RichEditControl persistNow failed', e)
    }
  }

  renderTemplateDisplay(displayValue) {
    const { prop, isDisabled, hasError, errorStyle, sx } = this.props
    return (
      <TextField
        value={displayValue}
        name={prop.key}
        key={`richedit-${prop.key}`}
        disabled={isDisabled}
        variant={'standard'}
        fullWidth
        multiline
        minRows={prop?.minRows || 2}
        maxRows={prop?.maxRows}
        inputProps={{ readOnly: true }}
        error={hasError() === true}
        style={errorStyle}
        sx={sx}
      />
    )
  }

  render() {
    const { value, prop, isDisabled, hasError, errorStyle, canUpdate, sx } = this.props
    const { editorState } = this.state

    const hasTemplate = typeof prop?.textTemplate === 'string' && prop.textTemplate.trim().length > 0
    if (hasTemplate) {
      // Compute display value similar to TextInputControl
      const formObj =
        this.props.formObject ||
        this.props.formObj ||
        this.props.obj ||
        this.props.form ||
        this.props.data ||
        this.props.record ||
        this.props.store?.formObject ||
        {}
      let displayValue = ''
      try {
        displayValue = parseTemplate(prop.textTemplate, { data: formObj, ...formObj }) || ''
      } catch {
        /* ignore */
      }
      return this.renderTemplateDisplay(displayValue)
    }

    const rt = this.resolveRTConfig(prop)
    const readOnly = canUpdate === false || prop?.readonly === true || isDisabled
    const toolbarHidden = rt.toolbar === false
    const height = rt.height || 180
    const borderError = hasError() === true
    const showEditor = typeof window !== 'undefined'

    if (!showEditor) {
      // SSR fallback: plain text view
      return this.renderTemplateDisplay(value || '')
    }

    return (
      <Box sx={{ width: '100%', ...(sx || {}) }} key={`richedit-${prop.key}`}>
        <Box
          sx={{
            border: 'none !important',
            boxShadow: 'none',
            borderRadius: 0,
            minHeight: height,
            '&:hover': { border: 'none', boxShadow: 'none' },
            position: 'relative',
            backgroundColor: 'transparent'
          }}
          style={errorStyle}
        >
          <WysiwygEditor
            editorState={editorState}
            onEditorStateChange={this.handleEditorChange}
            readOnly={readOnly}
            toolbarHidden={toolbarHidden}
            toolbar={
              toolbarHidden
                ? {}
                : rt.toolbarConfig || {
                    options: ['inline', 'list', 'link', 'history'],
                    inline: { options: ['bold', 'italic', 'underline', 'monospace'] },
                    list: { options: ['unordered', 'ordered'] },
                    history: { options: ['undo', 'redo'] }
                  }
            }
            wrapperStyle={{ minHeight: height, border: 'none', boxShadow: 'none', background: 'transparent' }}
            editorStyle={{
              minHeight: height - 40,
              padding: '8px 12px',
              cursor: readOnly ? 'not-allowed' : 'text',
              border: 'none',
              background: 'transparent'
            }}
            toolbarStyle={{ border: 'none', borderBottom: 'none', marginBottom: 0, boxShadow: 'none' }}
          />
          {prop?.icon && (
            <Box sx={{ position: 'absolute', top: 8, right: 8, opacity: 0.6 }}>
              <Icon icon={prop.icon} fontSize={18} />
            </Box>
          )}
        </Box>
      </Box>
    )
  }
}

export default inputBase(RichEditControl)
