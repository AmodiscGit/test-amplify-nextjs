import React from 'react'
import { Box, Stack, Typography, Collapse } from '@mui/material'
import { useDispatch, useSelector } from 'react-redux'
import { useLists, useListByWorkflowNode } from '../../s48Hooks/appHooks'
import { ListType } from 'src/s48/Hooks/useLists'
import ColumnPanel from '../columns/ColumnPanel'
import ColumnItem from '../columns/ColumnItem'
import useListParamsFromConfig from '../hooks/useListParamsFromConfig'
import Icon from 'src/@core/components/icon'
import ListCountBadge from '../../s48Components/ListCountBadge'
import { loadByParentList, getListKey } from 'src/s48/Store/slices/lists'

const PATH_TOKEN_REGEX = /[^.[\]]+/g
const TEMPLATE_TOKEN_REGEX = /\$\{([^}]+)}/g

const getValueByPath = (source, path) => {
  if (source == null || typeof path !== 'string' || path.length === 0) return undefined
  const tokens = path.match(PATH_TOKEN_REGEX)
  if (!tokens) return undefined
  return tokens.reduce((acc, token) => {
    if (acc == null) return undefined
    return acc[token]
  }, source)
}

const resolveTemplateString = (template, context) => {
  if (typeof template !== 'string') return template
  if (!template.includes('${')) return template
  return template.replace(TEMPLATE_TOKEN_REGEX, (_, expression) => {
    const value = getValueByPath(context, expression.trim())
    return value == null ? '' : String(value)
  })
}

const resolveFieldValue = (field, context, defaultRoot = 'parent') => {
  if (typeof field !== 'string' || field.length === 0) return undefined
  const path = field.includes('.') ? field : `${defaultRoot}.${field}`
  return getValueByPath(context, path)
}

const resolveConfigValues = (value, context) => {
  if (Array.isArray(value)) {
    return value.map(item => resolveConfigValues(item, context))
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).map(([key, val]) => [key, resolveConfigValues(val, context)])
    return Object.fromEntries(entries)
  }
  if (typeof value === 'string') {
    return resolveTemplateString(value, context)
  }
  return value
}

const sortItemsByKey = (items, sortKey) => {
  if (!Array.isArray(items)) return []
  if (!sortKey) return items
  try {
    return [...items].sort((a, b) => {
      const av = a?.[sortKey] ?? a?.props?.find?.(p => p?.key === sortKey)?.value
      const bv = b?.[sortKey] ?? b?.props?.find?.(p => p?.key === sortKey)?.value
      if (av == null && bv == null) return 0
      if (av == null) return 1
      if (bv == null) return -1
      return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' })
    })
  } catch (err) {
    return items
  }
}

const mergeListConfigs = (baseConfig, override) => {
  if (!override || typeof override !== 'object') return { ...baseConfig }
  const merged = { ...baseConfig }
  Object.entries(override).forEach(([key, value]) => {
    if (value === null) {
      delete merged[key]
    } else if (value !== undefined) {
      merged[key] = value
    }
  })
  return merged
}

// Lazy child preview: only load child list on rollover and select count from store
const useLazyChildPreview = (parentId, nextLevel, filterItemsByLevel) => {
  return useSelector(state => {
    if (!parentId) return { hasEntry: false, loading: false, count: 0 }
    const parentLists = state?.lists?.parentLists || {}
    const key = getListKey('parentLists', { parentId })
    const entry = parentLists?.[key]
    if (!entry) return { hasEntry: false, loading: false, count: 0 }
    const loaded = entry.loaded === true
    let rawItems = []
    if (entry._root instanceof Map) {
      rawItems = Array.from(entry._root.values())
    } else if (Array.isArray(entry._root)) {
      rawItems = entry._root
    }
    let filteredItems = rawItems
    if (typeof filterItemsByLevel === 'function') {
      try {
        const nextLevelItems = filterItemsByLevel(rawItems, nextLevel)
        if (Array.isArray(nextLevelItems)) {
          filteredItems = nextLevelItems
        }
      } catch (err) {
        filteredItems = rawItems
      }
    }
    return { hasEntry: true, loading: !loaded, count: filteredItems.length }
  })
}

const ColumnItemWithLazyChildren = ({
  item,
  compact,
  selected,
  onClick,
  allowOpen = false,
  level,
  filterItemsByLevel
}) => {
  const parentId = item?.obId
  const dispatch = useDispatch()
  const [requested, setRequested] = React.useState(false)
  const preview = useLazyChildPreview(parentId, (Number.isInteger(level) ? level : 0) + 1, filterItemsByLevel)
  const handleRollover = React.useCallback(() => {
    if (parentId) {
      setRequested(true)
      dispatch(loadByParentList({ parentId }))
    }
  }, [dispatch, parentId])
  const shouldShow = requested || preview?.hasEntry
  return (
    <ColumnItem
      item={item}
      compact={compact}
      allowOpen={allowOpen}
      selected={!!selected}
      childCount={shouldShow ? preview?.count : undefined}
      childLoading={shouldShow ? preview?.loading : undefined}
      onRollover={handleRollover}
      onClick={onClick}
    />
  )
}

const HierarchyChildGroup = ({
  group,
  baseListConfig,
  level,
  parent,
  selectedItem,
  onSelect,
  filterItemsByLevel,
  onCountChange,
  onLoadingChange
}) => {
  const listConfig = React.useMemo(
    () => mergeListConfigs(baseListConfig, group.listConfig),
    [baseListConfig, group.listConfig]
  )

  const listParams = useListParamsFromConfig(listConfig)

  const listData =
    listParams.listType === 'wfNodeLists'
      ? useListByWorkflowNode({ nodeId: listParams.nodeId, disableGlobalSearch: listParams.disableGlobalSearch })
      : useLists(listParams)

  const items = React.useMemo(() => {
    if (Array.isArray(listData?.objects)) return listData.objects
    if (Array.isArray(listData)) return listData
    return []
  }, [listData])

  const filteredItems = React.useMemo(() => filterItemsByLevel(items, level), [items, filterItemsByLevel, level])
  const sortedItems = React.useMemo(() => sortItemsByKey(filteredItems, group.sortKey), [filteredItems, group.sortKey])

  const loading = listData ? listData?.loading === true || listData?.loaded !== true : false
  const count = sortedItems.length

  React.useEffect(() => {
    if (typeof onCountChange === 'function') {
      onCountChange(group.key, count)
    }
  }, [group.key, count, onCountChange])

  React.useEffect(() => {
    if (typeof onLoadingChange === 'function') {
      onLoadingChange(group.key, loading)
    }
  }, [group.key, loading, onLoadingChange])

  const [collapsed, setCollapsed] = React.useState(group.defaultCollapsed ?? false)
  React.useEffect(() => {
    setCollapsed(group.defaultCollapsed ?? false)
  }, [group.defaultCollapsed, group.key, parent?.obId])

  const handleToggle = React.useCallback(() => {
    setCollapsed(prev => !prev)
  }, [])

  return (
    <Box
      sx={{
        borderRadius: 1,
        border: theme => `1px solid ${theme.palette.divider}`,
        overflow: 'hidden',
        backgroundColor: theme => theme.palette.background.paper
      }}
    >
      <Stack
        direction='row'
        alignItems='center'
        spacing={1}
        onClick={handleToggle}
        sx={{
          px: 1,
          py: 0.75,
          cursor: 'pointer',
          backgroundColor: theme => theme.palette.action.hover
        }}
      >
        <Icon icon={collapsed ? 'tabler:chevron-right' : 'tabler:chevron-down'} fontSize='1.25rem' />
        {group.icon ? <Icon icon={group.icon} fontSize='1.1rem' /> : null}
        <Typography variant='subtitle2'>{group.name}</Typography>
        <Box sx={{ ml: 'auto' }}>
          <ListCountBadge
            count={count}
            loading={loading}
            badgeColor='secondary'
            badgeColorZero='default'
            max={999}
            pulseOnSearch
            inline
          />
        </Box>
      </Stack>
      <Collapse in={!collapsed} timeout='auto' unmountOnExit>
        <Stack spacing={0.75} sx={{ px: 0.75, py: 0.75 }}>
          {loading && count === 0 ? (
            <Typography variant='body2' color='text.secondary'>
              Loading…
            </Typography>
          ) : null}
          {!loading && count === 0 ? (
            <Typography variant='body2' color='text.secondary'>
              No items
            </Typography>
          ) : null}
          {sortedItems.map((item, idx) => (
            <ColumnItem
              key={item?.obId + ':' + (item?.vid || '') || item?.tid || item?.id || `group-item-${idx}`}
              item={item}
              compact={false}
              allowOpen={false}
              selected={selectedItem?.obId === item?.obId && selectedItem?.vid === item?.vid}
              onClick={(itm, event) => {
                if (event?.preventDefault) event.preventDefault()
                if (event?.stopPropagation) event.stopPropagation()
                onSelect(level, itm)
              }}
            />
          ))}
        </Stack>
      </Collapse>
    </Box>
  )
}

const HierarchyChildColumn = ({
  parent,
  level,
  selectedItem,
  onSelect,
  headerColor,
  filterItemsByLevel,
  columnConfig,
  subnav,
  autoCollapseState,
  resolveColumnConfig,
  autoChildPreviewEnabled,
  globalAutoChildPreviewLimit
}) => {
  const baseListConfig = React.useMemo(() => {
    if (!parent?.obId) return { listType: 'none' }
    return {
      listType: ListType.CHILDREN,
      primaryKey: parent.obId,
      disableGlobalSearch: true
    }
  }, [parent?.obId])

  const templateContext = React.useMemo(
    () => ({ parent, level, subnav, column: columnConfig }),
    [parent, level, subnav, columnConfig]
  )

  const resolvedGroupDefinitions = React.useMemo(() => {
    if (!Array.isArray(columnConfig?.lists) || columnConfig.lists.length === 0) return []
    return columnConfig.lists
      .map((groupConfig, idx) => {
        if (!groupConfig) return null
        const groupContext = { ...templateContext, group: groupConfig }
        const resolvedGroup = resolveConfigValues(groupConfig, groupContext) || {}
        const rawName = resolvedGroup?.name
        const name = typeof rawName === 'string' && rawName.trim().length > 0 ? rawName.trim() : `Group ${idx + 1}`
        const rawKey = resolvedGroup?.key
        const key =
          typeof rawKey === 'string' && rawKey.trim().length > 0
            ? rawKey.trim()
            : `${parent?.obId || 'parent'}:${level}:${idx}`
        return {
          key,
          name,
          icon:
            typeof resolvedGroup?.icon === 'string' && resolvedGroup.icon.trim().length > 0
              ? resolvedGroup.icon.trim()
              : null,
          defaultCollapsed: resolvedGroup?.defaultCollapsed ?? false,
          listConfig: resolvedGroup?.list && typeof resolvedGroup.list === 'object' ? resolvedGroup.list : null,
          sortKey: resolvedGroup?.sortKey ?? columnConfig?.sortKey
        }
      })
      .filter(Boolean)
  }, [columnConfig?.lists, columnConfig?.sortKey, level, parent?.obId, templateContext])

  const useGroupedMode = resolvedGroupDefinitions.length > 0

  const resolvedListConfig = React.useMemo(() => {
    if (useGroupedMode) return null
    if (!columnConfig?.list) return null
    return resolveConfigValues(columnConfig.list, templateContext)
  }, [columnConfig?.list, templateContext, useGroupedMode])

  const listConfig = React.useMemo(() => {
    if (useGroupedMode) return { listType: 'none' }
    if (!resolvedListConfig) return baseListConfig
    return mergeListConfigs(baseListConfig, resolvedListConfig)
  }, [baseListConfig, resolvedListConfig, useGroupedMode])

  const listParams = useListParamsFromConfig(listConfig)

  const listData =
    listParams.listType === 'wfNodeLists'
      ? useListByWorkflowNode({ nodeId: listParams.nodeId, disableGlobalSearch: listParams.disableGlobalSearch })
      : useLists(listParams)
  const items = React.useMemo(() => {
    if (Array.isArray(listData?.objects)) return listData.objects
    if (Array.isArray(listData)) return listData
    return []
  }, [listData])
  const filteredItems = React.useMemo(() => filterItemsByLevel(items, level), [items, filterItemsByLevel, level])
  const loading = listData ? listData?.loading === true || listData?.loaded !== true : false
  const count = Array.isArray(filteredItems) ? filteredItems.length : 0

  // Disable auto child preview prefetch; we'll fetch counts lazily on rollover

  const groupKeySignature = React.useMemo(
    () => (resolvedGroupDefinitions.length > 0 ? resolvedGroupDefinitions.map(group => group.key).join('|') : ''),
    [resolvedGroupDefinitions]
  )

  const [groupCounts, setGroupCounts] = React.useState({})
  const [groupLoadingState, setGroupLoadingState] = React.useState({})

  React.useEffect(() => {
    if (!useGroupedMode) return
    setGroupCounts({})
    setGroupLoadingState({})
  }, [useGroupedMode, parent?.obId, groupKeySignature])

  const handleGroupCountChange = React.useCallback((key, value) => {
    setGroupCounts(prev => {
      if (prev[key] === value) return prev
      return { ...prev, [key]: value }
    })
  }, [])

  const handleGroupLoadingChange = React.useCallback((key, value) => {
    setGroupLoadingState(prev => {
      if (prev[key] === value) return prev
      return { ...prev, [key]: value }
    })
  }, [])

  const aggregatedGroupCount = React.useMemo(
    () =>
      Object.values(groupCounts).reduce((total, current) => {
        const numeric = Number(current)
        return total + (Number.isFinite(numeric) ? numeric : 0)
      }, 0),
    [groupCounts]
  )

  const aggregatedGroupLoading = React.useMemo(() => {
    if (!useGroupedMode) return false
    if (resolvedGroupDefinitions.length === 0) return false
    return resolvedGroupDefinitions.some(group => groupLoadingState[group.key] !== false)
  }, [useGroupedMode, resolvedGroupDefinitions, groupLoadingState])

  if (!parent?.obId) {
    return null
  }

  const defaultTitle = parent?.objName || parent?.name || `Level ${level}`
  const defaultIcon = parent?.icon || parent?.metaData?.icon

  const resolvedTitle = React.useMemo(() => {
    if (!columnConfig) return defaultTitle
    const fieldValue = resolveFieldValue(columnConfig.titleField, templateContext)
    if (fieldValue != null && String(fieldValue).trim().length > 0) return String(fieldValue)
    if (columnConfig.title != null) {
      const templated = resolveTemplateString(columnConfig.title, templateContext)
      if (templated != null && String(templated).trim().length > 0) return String(templated)
    }
    return defaultTitle
  }, [columnConfig, templateContext, defaultTitle])

  const resolvedIcon = React.useMemo(() => {
    if (!columnConfig) return defaultIcon
    const fieldValue = resolveFieldValue(columnConfig.iconField, templateContext)
    if (fieldValue != null && String(fieldValue).trim().length > 0) return String(fieldValue)
    if (columnConfig.icon != null) {
      const templated = resolveTemplateString(columnConfig.icon, templateContext)
      if (templated != null && String(templated).trim().length > 0) return String(templated)
    }
    return defaultIcon
  }, [columnConfig, templateContext, defaultIcon])

  const resolvedHeaderColor = columnConfig?.headerColor ?? headerColor
  const resolvedDisableAutoCollapse = columnConfig?.disableAutoCollapse ?? true
  const resolvedSortKey = columnConfig?.sortKey

  const renderItem = (item, { compact }) => (
    <ColumnItemWithLazyChildren
      item={item}
      compact={compact}
      allowOpen={false}
      selected={selectedItem?.obId === item?.obId && selectedItem?.vid === item?.vid}
      level={level}
      filterItemsByLevel={filterItemsByLevel}
      onClick={(itm, event) => {
        if (event?.preventDefault) event.preventDefault()
        if (event?.stopPropagation) event.stopPropagation()
        onSelect(level, itm)
      }}
    />
  )

  const renderGroup = React.useCallback(
    (groupItem, options) => {
      if (options?.compact) {
        const compactCount = groupCounts[groupItem.key] ?? 0
        const compactLoading = groupLoadingState[groupItem.key] ?? false
        return (
          <Stack spacing={0.5} sx={{ px: 0.5, py: 0.5 }}>
            <Typography variant='body2' sx={{ fontWeight: 600 }}>
              {groupItem.name}
            </Typography>
            <ListCountBadge
              count={compactCount}
              loading={compactLoading}
              badgeColor='secondary'
              badgeColorZero='default'
              max={999}
              pulseOnSearch
              inline
            />
          </Stack>
        )
      }
      return (
        <HierarchyChildGroup
          group={groupItem}
          baseListConfig={baseListConfig}
          level={level}
          parent={parent}
          selectedItem={selectedItem}
          onSelect={onSelect}
          filterItemsByLevel={filterItemsByLevel}
          onCountChange={handleGroupCountChange}
          onLoadingChange={handleGroupLoadingChange}
        />
      )
    },
    [
      baseListConfig,
      level,
      parent,
      selectedItem,
      onSelect,
      filterItemsByLevel,
      handleGroupCountChange,
      handleGroupLoadingChange,
      groupCounts,
      groupLoadingState
    ]
  )

  const columnItems = useGroupedMode ? resolvedGroupDefinitions : filteredItems
  const columnCount = useGroupedMode ? aggregatedGroupCount : count
  const columnLoading = useGroupedMode ? aggregatedGroupLoading : loading
  const columnSortKey = useGroupedMode ? null : resolvedSortKey
  const columnRenderItem = useGroupedMode ? renderGroup : renderItem

  return (
    <ColumnPanel
      title={resolvedTitle}
      icon={resolvedIcon}
      items={columnItems}
      sortKey={columnSortKey}
      count={columnCount}
      loading={columnLoading}
      headerColor={resolvedHeaderColor}
      disableAutoCollapse={resolvedDisableAutoCollapse}
      renderItem={columnRenderItem}
      autoCollapseState={autoCollapseState}
    />
  )
}

const HierarchyBoard = ({ subnav }) => {
  const rootParams = useListParamsFromConfig(subnav)
  const hierarchyConfig = subnav?.hierarchyBoard || {}

  const autoCollapseLevel = React.useMemo(() => {
    const raw = hierarchyConfig?.autoCollapseLevel ?? subnav?.autoCollapseLevel
    if (raw == null) return null
    const parsed = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number.parseInt(raw, 10) : Number(raw)
    if (!Number.isFinite(parsed)) return null
    const normalized = Math.floor(parsed)
    return normalized >= 0 ? normalized : null
  }, [hierarchyConfig?.autoCollapseLevel, subnav?.autoCollapseLevel])

  const disableAutoChildPreview =
    hierarchyConfig?.disableAutoChildPreview === true || subnav?.disableAutoChildPreview === true

  const autoChildPreviewLimit = React.useMemo(() => {
    const raw = hierarchyConfig?.autoChildPreviewLimit ?? subnav?.autoChildPreviewLimit
    if (raw == null) return undefined
    const parsed = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number.parseInt(raw, 10) : Number(raw)
    if (!Number.isFinite(parsed)) return undefined
    return Math.max(1, Math.floor(parsed))
  }, [hierarchyConfig?.autoChildPreviewLimit, subnav?.autoChildPreviewLimit])

  const rawAllowedNamespaces = React.useMemo(() => {
    if (Array.isArray(hierarchyConfig?.allowedNameSpaces)) return hierarchyConfig.allowedNameSpaces
    if (Array.isArray(subnav?.allowedNameSpaces)) return subnav.allowedNameSpaces
    return null
  }, [hierarchyConfig?.allowedNameSpaces, subnav?.allowedNameSpaces])

  const allowedNamespaceSet = React.useMemo(() => {
    if (!Array.isArray(rawAllowedNamespaces)) return null
    const trimmed = rawAllowedNamespaces
      .map(ns => (typeof ns === 'string' ? ns.trim() : ''))
      .filter(ns => ns.length > 0)
    return trimmed.length > 0 ? new Set(trimmed) : null
  }, [rawAllowedNamespaces])

  const rawLevelConfigs = React.useMemo(() => {
    if (Array.isArray(hierarchyConfig?.levels)) return hierarchyConfig.levels
    if (Array.isArray(subnav?.hierarchyLevels)) return subnav.hierarchyLevels
    return null
  }, [hierarchyConfig?.levels, subnav?.hierarchyLevels])

  const perLevelAllowedSets = React.useMemo(() => {
    if (!Array.isArray(rawLevelConfigs)) return null
    const map = new Map()
    rawLevelConfigs.forEach((lvlCfg, idx) => {
      if (!lvlCfg) return
      const levelIdxRaw = lvlCfg.level
      const levelIdx = Number.isInteger(levelIdxRaw)
        ? levelIdxRaw
        : typeof levelIdxRaw === 'string' && levelIdxRaw.trim() !== '' && !Number.isNaN(Number(levelIdxRaw))
        ? Number(levelIdxRaw)
        : idx
      if (!Number.isInteger(levelIdx) || levelIdx < 0) return
      if (!Array.isArray(lvlCfg.allowedNameSpaces)) return
      const entries = lvlCfg.allowedNameSpaces
        .map(ns => (typeof ns === 'string' ? ns.trim() : ''))
        .filter(ns => ns.length > 0)
      if (entries.length === 0) return
      map.set(levelIdx, new Set(entries))
    })
    return map.size > 0 ? map : null
  }, [rawLevelConfigs])

  const extractNamespace = React.useCallback(item => {
    return (
      item?.nameSpace ||
      item?.metaData?.nameSpace ||
      item?.namespace ||
      item?.siloNameSpace ||
      item?.props?.find?.(p => p?.key === 'nameSpace')?.value ||
      null
    )
  }, [])

  const resolveColumnConfig = React.useCallback(
    (parentItem, level) => {
      const namespaceColumns = hierarchyConfig?.namespaceColumns
      if (!namespaceColumns || typeof namespaceColumns !== 'object') return null
      const ns = extractNamespace(parentItem)
      if (!ns) return null
      const rawConfig = namespaceColumns[ns]
      if (!rawConfig) return null
      const configs = Array.isArray(rawConfig) ? rawConfig : [rawConfig]
      const normalizedLevel = Number(level)
      if (!Number.isNaN(normalizedLevel)) {
        const exactMatch = configs.find(cfg => {
          if (!cfg || cfg.level == null) return false
          const cfgLevel = Number(cfg.level)
          return !Number.isNaN(cfgLevel) && cfgLevel === normalizedLevel
        })
        if (exactMatch) return exactMatch
      }
      return (
        configs.find(cfg => {
          if (!cfg) return false
          if (cfg.level == null) return true
          if (typeof cfg.level === 'string' && cfg.level.trim().length === 0) return true
          return false
        }) || null
      )
    },
    [hierarchyConfig?.namespaceColumns, extractNamespace]
  )

  const isNamespaceAllowed = React.useCallback(
    (item, level) => {
      const ns = extractNamespace(item)
      const levelSet = perLevelAllowedSets?.get(level)
      if (levelSet) {
        if (!ns) return false
        return levelSet.has(ns)
      }
      if (allowedNamespaceSet) {
        if (!ns) return false
        return allowedNamespaceSet.has(ns)
      }
      return true
    },
    [allowedNamespaceSet, perLevelAllowedSets, extractNamespace]
  )

  const filterItemsByLevel = React.useCallback(
    (items, level) => {
      if (!Array.isArray(items)) return []
      if (level === 0) return items
      if (!allowedNamespaceSet && !perLevelAllowedSets) return items
      return items.filter(item => isNamespaceAllowed(item, level))
    },
    [allowedNamespaceSet, perLevelAllowedSets, isNamespaceAllowed]
  )
  const rootData =
    rootParams.listType === 'wfNodeLists'
      ? useListByWorkflowNode({ nodeId: rootParams.nodeId, disableGlobalSearch: rootParams.disableGlobalSearch })
      : useLists(rootParams.listType ? rootParams : { listType: 'none' })

  const rootItemsRaw = React.useMemo(() => {
    if (Array.isArray(rootData?.objects)) return rootData.objects
    if (Array.isArray(rootData)) return rootData
    return []
  }, [rootData])
  const rootItems = rootItemsRaw
  // Disable root auto child preview prefetch; fetch lazily on rollover
  const rootLoading = rootData ? rootData?.loading === true || rootData?.loaded !== true : false
  const [selection, setSelection] = React.useState([])

  const totalColumns = selection.length + 1

  const computeAutoCollapseState = React.useCallback(
    level => {
      if (!Number.isInteger(autoCollapseLevel) || autoCollapseLevel < 0) return null
      if (totalColumns <= autoCollapseLevel) return null
      return level < totalColumns - autoCollapseLevel ? 'collapse' : null
    },
    [autoCollapseLevel, totalColumns]
  )

  React.useEffect(() => {
    setSelection([])
  }, [subnav?.tid])

  React.useEffect(() => {
    if (!allowedNamespaceSet && !perLevelAllowedSets) return
    setSelection(prev => {
      let changed = false
      const next = []
      prev.forEach((item, idx) => {
        if (idx === 0) {
          next.push(item)
          return
        }
        if (!isNamespaceAllowed(item, idx)) {
          changed = true
          return
        }
        next.push(item)
      })
      return changed ? next : prev
    })
  }, [allowedNamespaceSet, perLevelAllowedSets, isNamespaceAllowed])

  const handleSelect = React.useCallback(
    (level, item) => {
      setSelection(prev => {
        const next = prev.slice(0, level)
        if (!item) return next
        if (level > 0 && !isNamespaceAllowed(item, level)) return next
        return [...next, item]
      })
    },
    [isNamespaceAllowed]
  )

  const headerColor = subnav?.headerColor
  const rootTitle = subnav?.name || 'Items'
  const rootIcon = subnav?.icon

  return (
    <Box sx={{ display: 'flex', gap: 2, px: 2, py: 2, overflowX: 'auto', height: '100%' }}>
      <ColumnPanel
        title={rootTitle}
        icon={rootIcon}
        items={rootItems}
        count={Array.isArray(rootItems) ? rootItems.length : 0}
        loading={rootLoading}
        headerColor={headerColor}
        disableAutoCollapse
        autoCollapseState={computeAutoCollapseState(0)}
        renderItem={(item, { compact }) => (
          <ColumnItemWithLazyChildren
            item={item}
            compact={compact}
            allowOpen={false}
            selected={selection[0]?.obId === item?.obId && selection[0]?.vid === item?.vid}
            level={0}
            filterItemsByLevel={filterItemsByLevel}
            onClick={(itm, event) => {
              if (event?.preventDefault) event.preventDefault()
              if (event?.stopPropagation) event.stopPropagation()
              handleSelect(0, itm)
            }}
          />
        )}
      />
      {selection.map((parent, index) => {
        const level = index + 1
        const columnConfig = resolveColumnConfig(parent, level)
        return (
          <HierarchyChildColumn
            key={(parent?.obId || parent?.id || parent?.tid || `level-${index}`) + `:${level}`}
            parent={parent}
            level={level}
            selectedItem={selection[index + 1]}
            onSelect={handleSelect}
            headerColor={headerColor}
            filterItemsByLevel={filterItemsByLevel}
            columnConfig={columnConfig}
            subnav={subnav}
            autoCollapseState={computeAutoCollapseState(level)}
            resolveColumnConfig={resolveColumnConfig}
            autoChildPreviewEnabled={!disableAutoChildPreview}
            globalAutoChildPreviewLimit={autoChildPreviewLimit}
          />
        )
      })}
    </Box>
  )
}

export default HierarchyBoard
