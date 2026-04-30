/**
 * Pure builder for SubnavItem objects.
 * Separates mapping logic from UI layer.
 * @param {Object} params
 * @param {Object} params.form - form state object from SubnavItemEditorModal
 * @param {Array<string>} params.actionsEdit - current ordered actions array
 * @param {Object|undefined} params.initialItem - original item (for tid reuse)
 * @param {Function} params.generateTid - function returning new tid when needed
 * @param {Object} params.ListType - enum imported from useLists
 * @returns {Object} SubnavItem
 */
export function buildItemFromForm({ form, actionsEdit, initialItem, generateTid, ListType }) {
  const actions = (actionsEdit && Array.isArray(actionsEdit) ? actionsEdit : (form.actionsInput || '').split(','))
    .map(s => (s || '').trim())
    .filter(Boolean)

  const newItem = {
    name: form.name || 'New Item',
    default: Boolean(form.default),
    icon: form.icon || 'ri:file-list-2-line',
    listType: form.listType || ListType.NAME_SPACE,
    primaryKey: '',
    showCount: Boolean(form.showCount),
    contentArea: form.contentArea || 'table',
    tid: initialItem?.tid || generateTid(),
    actions
  }

  switch (form.listType) {
    case ListType.NAME_SPACE:
    case ListType.NAME_SPACE2: {
      const ns = (form.nameSpace || form.primaryKey || '').trim()
      if (ns) {
        newItem.primaryKey = ns
        newItem.nameSpace = ns
      }
      if (form.secondaryKey) newItem.secondaryKey = form.secondaryKey
      break
    }
    case ListType.WORKFLOW_NODE: {
      const id = (form.workflowNodeId || form.primaryKey || '').trim()
      if (id) newItem.primaryKey = id
      break
    }
    case ListType.CHILDREN: {
      const pid = (form.parentId || form.primaryKey || '').trim()
      if (pid) newItem.primaryKey = pid
      if (form.secondaryKey) newItem.secondaryKey = form.secondaryKey
      break
    }
    case ListType.CHILDREN_NAMESPACE: {
      const pid = (form.parentId || form.primaryKey || '').trim()
      if (pid) newItem.primaryKey = pid
      if (form.nameSpace) newItem.nameSpace = form.nameSpace
      if (form.nameSpace) newItem.secondaryKey = form.nameSpace
      break
    }
    case ListType.SILOA:
    case ListType.SILOB:
    case ListType.SILOC:
    case ListType.SILOD:
    case ListType.SILOE:
    case ListType.SILOF:
    case ListType.SILOG: {
      if (form.siloNameSpace) {
        newItem.siloNameSpace = form.siloNameSpace
        newItem.nameSpace = form.siloNameSpace
      }
      if (form.siloValue) {
        newItem.siloValue = form.siloValue
        newItem.primaryKey = form.siloValue
      }
      break
    }
    default: {
      if (form.primaryKey) newItem.primaryKey = form.primaryKey
      break
    }
  }

  return newItem
}
