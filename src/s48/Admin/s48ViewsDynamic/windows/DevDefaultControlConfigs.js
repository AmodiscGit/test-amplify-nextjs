// Centralized default/example configs for controls dropped from DevInspector
// Export a function so we can generate unique keys for nested defaults (e.g., tabs/columns)

const uid = (prefix = '') => `${prefix}${Math.random().toString(36).slice(2, 8)}_${Date.now().toString().slice(-4)}`

// Static defaults for simple input/display controls
const simpleDefaults = {
  STR: {},
  NUM: {},
  LOOKUP: {
    lookup: {
      options: [
        { value: 'OPT1', label: 'Option 1' },
        { value: 'OPT2', label: 'Option 2' }
      ]
    }
  },
  BOOL: { defaultValue: false },
  CALCSIMPLE: { calculation: { expression: '', decimalPlaces: 1, formatThousands: true } },
  RICH: {
    richText: {
      html: true,
      storeHtml: true,
      escapeHtml: true,
      plainText: false,
      richExport: true,
      height: 200,
      debounceMs: 600,
      toolbar: true,
      toolbarConfig: {
        options: ['inline', 'blockType', 'list', 'link', 'history'],
        inline: { options: ['bold', 'italic', 'underline', 'monospace', 'strikethrough'] },
        blockType: { inDropdown: true, options: ['Normal', 'H1', 'H2', 'H3'] },
        list: { options: ['unordered', 'ordered', 'indent', 'outdent'] },
        link: { showOpenOptionOnHover: true },
        history: { options: ['undo', 'redo'] }
      }
    }
  },
  RICHTEXT: {
    richText: {
      html: true,
      storeHtml: true,
      escapeHtml: true,
      plainText: false,
      richExport: true,
      height: 200,
      debounceMs: 600,
      toolbar: true,
      toolbarConfig: {
        options: ['inline', 'blockType', 'list', 'textAlign', 'colorPicker', 'link', 'history'],
        inline: { options: ['bold', 'italic', 'underline', 'strikethrough', 'monospace'] },
        blockType: { inDropdown: true, options: ['Normal', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'Blockquote', 'Code'] },
        list: { options: ['unordered', 'ordered', 'indent', 'outdent'] },
        textAlign: { options: ['left', 'center', 'right', 'justify'] },
        colorPicker: { className: undefined },
        link: { showOpenOptionOnHover: true },
        history: { options: ['undo', 'redo'] }
      }
    }
  },
  OBJREF: { lookup: { nameSpace: '', template: '', showpop: true } },
  OBJLOOKUP: { lookup: { nameSpace: '', template: '' }, multiple: false },
  OBJLOOKUPADV: { lookup: { nameSpace: '', template: '', searchFields: [] } },
  DATEPICK: {},
  DATEDISP: { format: 'dd/MM/yyyy' },
  COLORPICKER: { defaultValue: '#000000' },
  FILES: { fileTypes: [] },
  ALERT: { severity: 'info' },
  PATH: { rootNameSpace: null, showLeaf: true, separator: '›', labelKey: 'objName', maxDepth: 10, size: 'medium' },
  CUSTOM: { customComponent: '', props: {} },
  DIVIDER: {},
  SPACER: {},
  // Minimal skeleton so LISTGRID renders without errors and can be edited
  LISTGRID: {
    list: {
      type: 'parentLists',
      primaryKey: 'obId',
      columns: [{ col: 'objName' }, { col: 'updatedAt' }, { col: 'editor' }, { col: 'creator' }]
    }
  }
}

// Dynamic defaults for layout-like controls where nested structure helps users get started
const dynamicDefaults = type => {
  switch (type) {
    case 'TABS': {
      const t1 = uid('tab1_')
      const t2 = uid('tab2_')
      return {
        autoCard: false,
        controls: [
          { key: t1, label: 'Tab 1', controls: [] },
          { key: t2, label: 'Tab 2', controls: [] }
        ]
      }
    }
    case 'CARD':
      return { controls: [] }
    case 'BOX':
      return { controls: [] }
    case 'ACCORDION':
      return { defaultExpanded: false, controls: [] }
    case 'ROW':
      return { controls: [] }
    case 'COLUMNS': {
      const c1 = uid('col1_')
      const c2 = uid('col2_')
      return {
        // width is a hint; renderer may treat as xs grid size or ignore
        controls: [
          { key: c1, label: 'Column 1', colsize: 6, controls: [] },
          { key: c2, label: 'Column 2', colsize: 6, controls: [] }
        ]
      }
    }
    default:
      return {}
  }
}

export const getDefaultConfig = controlType => {
  if (!controlType) return {}
  // Prefer dynamic defaults for known layout types
  const dyn = dynamicDefaults(controlType)
  if (dyn && Object.keys(dyn).length) return dyn
  // Fallback to simple defaults
  return simpleDefaults[controlType] ? { ...simpleDefaults[controlType] } : {}
}

export default getDefaultConfig
