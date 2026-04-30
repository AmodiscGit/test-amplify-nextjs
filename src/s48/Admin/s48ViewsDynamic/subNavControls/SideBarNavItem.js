/* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */
import React, { memo, useEffect, useState, useRef, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import _ from 'lodash'
import ListItem from '@mui/material/ListItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Badge from '@mui/material/Badge'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Stack from '@mui/material/Stack'
import Icon from 'src/@core/components/icon'
import { styled } from '@mui/material/styles'
import Popper from '@mui/material/Popper'
import {
  useLists,
  useNamespaceList,
  useParentList,
  useParentNamespaceList,
  useSiloList,
  useListByWorkflowNode,
  useGlobal
} from '../../s48Hooks/appHooks'
import {
  useListBySiloA,
  useListBySiloB,
  useListBySiloC,
  useListBySiloD,
  useListBySiloE,
  useListBySiloF,
  useListBySiloG
} from '../../../Hooks/useListBySilo'
import { activeSubnav } from 'src/s48/Store/slices/modules'
import { useWindowManager } from '../../s48Hooks/appHooks'
import CircularProgress from '@mui/material/CircularProgress'
import ListCountBadge from '../../s48Components/ListCountBadge'

const ListItemStyled = styled(ListItem)(({ theme }) => ({
  borderLeftWidth: '5px',
  borderLeftStyle: 'solid',
  height: '35px',
  padding: theme.spacing(0, 4),
  marginBottom: theme.spacing(1),
  position: 'relative'
}))

const SideBarNavItem = props => {
  const {
    item,
    handleListItemClick,
    handleListItemDoubleClick,
    index,
    draggable,
    onDragStart,
    onDragOver,
    onDrop,
    onDragEnd,
    isDragging,
    draggingIndex,
    flatIndex,
    onHandleDragMove,
    onHandleMouseDown,
    showDragHandle,
    onEdit,
    onDelete,
    onRenameQuick,
    onIconQuick
  } = props
  //console.log(`=========SideBarNavItem item`, item)
  //const module = useSelector(activeModuleConfig)
  // Select only the primitive we need to minimize re-renders on global state changes
  const activeTid = useSelector(state => activeSubnav(state)?.tid)

  // Single source of truth: global search string
  const { globalSearchValue } = useGlobal()
  const dispatch = useDispatch()

  const { devMode } = useWindowManager()
  const [isHovered, setIsHovered] = useState(false)
  const [isPillHovered, setIsPillHovered] = useState(false)
  const anchorRef = useRef(null)

  // Dev pill and rollover styling to mirror InputHOC
  const devHandleHoverBg = '#E3F2FD'

  const devIconButtonSx = {
    width: 25,
    height: 25,
    p: 0,
    color: 'primary.dark',
    transition: 'background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease',
    '&:hover': {
      backgroundColor: 'rgba(0,0,0,0.72)',
      color: '#D0D3D7'
    }
  }
  const devIconFontSize = 15

  const toolTipSlot = {
    popper: {
      sx: { zIndex: 9999999999 },
      modifiers: [{ name: 'offset', options: { offset: [0, -10] } }]
    }
  }

  const listParams = useMemo(
    () => ({
      listType: item?.listType,
      primaryKey: item?.primaryKey ?? item?.typeFilter,
      secondaryKey: item?.secondaryKey,
      siloValue: item?.primaryKey ?? item?.siloValue,
      siloNameSpace: item?.siloNameSpace ?? item?.nameSpace,
      nameSpace: item?.nameSpace ?? item?.siloNameSpace,
      filterKey: item?.filterKey,
      filterValue: item?.filterValue,
      disableGlobalSearch: item?.disableGlobalSearch === true,
      // normalized mirrors for the hook normalizer
      parentId:
        item?.listType === 'parentLists' || item?.listType === 'parentListsNameSpace'
          ? item?.primaryKey ?? item?.typeFilter
          : undefined,
      namespace:
        item?.listType === 'nameSpaceLists'
          ? item?.nameSpace ?? item?.siloNameSpace
          : item?.listType === 'parentListsNameSpace'
          ? item?.secondaryKey ?? item?.nameSpace
          : undefined,
      // Extract just the layer letter (A|B|C|D) from listType like 'siloALists'
      layer: item?.listType?.startsWith('silo') ? item?.listType?.charAt(4).toUpperCase() : undefined,
      value: item?.listType?.startsWith('silo') ? item?.siloValue ?? item?.primaryKey : undefined
    }),
    [
      item?.listType,
      item?.primaryKey,
      item?.typeFilter,
      item?.secondaryKey,
      item?.siloValue,
      item?.siloNameSpace,
      item?.nameSpace,
      item?.filterKey,
      item?.filterValue
    ]
  )

  const trimmedSearch = typeof globalSearchValue === 'string' ? globalSearchValue.trim() : ''
  const searchActive = trimmedSearch.length > 0

  // Prefer wrappers when listType is clearly discriminated
  let listData
  switch (item?.listType) {
    case 'nameSpaceLists':
      listData = useNamespaceList({
        namespace: listParams.nameSpace || listParams.primaryKey,
        name: listParams.secondaryKey,
        filterKey: listParams.filterKey,
        filterValue: listParams.filterValue,
        disableGlobalSearch: item?.disableGlobalSearch === true
      })
      break
    case 'wfNodeLists':
    case 'nodeLists': {
      // Use dedicated hook to ensure consistent loader + deref behavior
      const nodeId = item?.workflowNodeId ?? listParams.primaryKey
      listData = useListByWorkflowNode({ nodeId, disableGlobalSearch: item?.disableGlobalSearch === true })
      break
    }
    case 'parentLists':
      listData = useParentList({
        parentId: listParams.primaryKey,
        name: listParams.secondaryKey,
        filterKey: listParams.filterKey,
        filterValue: listParams.filterValue,
        disableGlobalSearch: item?.disableGlobalSearch === true
      })
      break
    case 'parentListsNameSpace':
      listData = useParentNamespaceList({
        parentId: listParams.primaryKey,
        namespace: listParams.secondaryKey ?? listParams.nameSpace,
        filterKey: listParams.filterKey,
        filterValue: listParams.filterValue,
        disableGlobalSearch: item?.disableGlobalSearch === true
      })
      break
    case 'siloALists':
      listData = useListBySiloA({
        nameSpace: listParams.siloNameSpace ?? listParams.nameSpace,
        siloValue: listParams.siloValue ?? listParams.primaryKey,
        disableGlobalSearch: item?.disableGlobalSearch === true
      })
      break
    case 'siloBLists':
      listData = useListBySiloB({
        nameSpace: listParams.siloNameSpace ?? listParams.nameSpace,
        siloValue: listParams.siloValue ?? listParams.primaryKey,
        disableGlobalSearch: item?.disableGlobalSearch === true
      })
      break
    case 'siloCLists':
      listData = useListBySiloC({
        nameSpace: listParams.siloNameSpace ?? listParams.nameSpace,
        siloValue: listParams.siloValue ?? listParams.primaryKey,
        disableGlobalSearch: item?.disableGlobalSearch === true
      })
      break
    case 'siloDLists':
      listData = useListBySiloD({
        nameSpace: listParams.siloNameSpace ?? listParams.nameSpace,
        siloValue: listParams.siloValue ?? listParams.primaryKey,
        disableGlobalSearch: item?.disableGlobalSearch === true
      })
      break
    case 'siloELists':
      listData = useListBySiloE({
        nameSpace: listParams.siloNameSpace ?? listParams.nameSpace,
        siloValue: listParams.siloValue ?? listParams.primaryKey,
        disableGlobalSearch: item?.disableGlobalSearch === true
      })
      break
    case 'siloFLists':
      listData = useListBySiloF({
        nameSpace: listParams.siloNameSpace ?? listParams.nameSpace,
        siloValue: listParams.siloValue ?? listParams.primaryKey,
        disableGlobalSearch: item?.disableGlobalSearch === true
      })
      break
    case 'siloGLists':
      listData = useListBySiloG({
        nameSpace: listParams.siloNameSpace ?? listParams.nameSpace,
        siloValue: listParams.siloValue ?? listParams.primaryKey,
        disableGlobalSearch: item?.disableGlobalSearch === true
      })
      break
    default:
      listData = useLists(listParams)
  }

  // Loading state: prefer explicit flags from the store
  const isLoaded = listData?.loaded === true
  const isLoading = item?.showCount === true && (listData?.loading === true || listData?.loaded !== true)

  // Minimal count logic: use listData.count which reflects filters/search via useLists
  const badgeNumber = Number.isFinite(listData?.count)
    ? listData.count
    : Array.isArray(listData?.objects)
    ? listData.objects.length
    : 0
  const searchApplied = searchActive

  const badgeContent = isLoading ? (
    <CircularProgress size={10} thickness={4} sx={{ color: 'common.white' }} />
  ) : (
    badgeNumber
  )

  // Debug logs for tracing sidebar badge decisions
  // useEffect(() => {
  //   try {
  //     console.debug('[SideBarNavItem] debug', {
  //       tid: item?.tid,
  //       listType: item?.listType,
  //       listKeyPreview: {
  //         ns: listParams?.nameSpace || listParams?.secondaryKey || listParams?.siloNameSpace,
  //         pk: listParams?.primaryKey,
  //         silo: listParams?.layer ? `${listParams?.layer}:${listParams?.siloValue}` : undefined
  //       },
  //       isLoaded,
  //       count,
  //       searchQuery,
  //       storeSearchApplied,
  //       storeFilteredCount,
  //       computedFilteredCount,
  //       variantId,
  //       using: storeSearchApplied ? 'store' : 'computed'
  //     })
  //   } catch {}
  // }, [
  //   item?.tid,
  //   item?.listType,
  //   listParams?.nameSpace,
  //   listParams?.secondaryKey,
  //   listParams?.siloNameSpace,
  //   listParams?.primaryKey,
  //   listParams?.layer,
  //   listParams?.siloValue,
  //   isLoaded,
  //   count,
  //   searchQuery,
  //   storeSearchApplied,
  //   storeFilteredCount,
  //   computedFilteredCount,
  //   variantId
  // ])

  const hasTicket = () => {
    if (item?.showCount !== true) {
      return 0
    }
    if (listData?.objects?.length > 0) {
      const hasTicket = listData.objects.filter(ticket => ticket?.s48openticketcount > 0)
      //console.log(`SideBarNavItem hasTicket`, hasTicket)
      return hasTicket?.length ?? 0
    }
    return 0
  }

  //console.log(`SideBarNavItem module`, module)
  //console.log(`SideBarNavItem module subNavs`, module.subNav)
  //console.log(`SideBarNavItem subNav`, subNav)
  const isActive = activeTid === item.tid

  const handleSubNavEditClick = event => {
    event.stopPropagation()
    onEdit && onEdit(item)
  }

  const handleDragEnter = e => {
    if (onDragOver) onDragOver(e)
  }

  const handleRename = () => {
    // Open micro quick rename modal
    if (onRenameQuick) onRenameQuick(item)
  }

  const handleChangeIcon = () => {
    // Open micro quick icon modal
    if (onIconQuick) onIconQuick(item)
  }

  const handleAdvanced = () => {
    if (onEdit) onEdit(item)
  }

  const handleDelete = () => {
    // Delegate to parent so it can open confirm modal and persist
    if (onDelete) onDelete(item)
  }

  // Label text (no inline count)
  const labelText = item?.name ?? ''

  // No extra badge styling: let the MUI Badge render its default geometry

  // Dev-only debug log for the active item to compare shapes
  useEffect(() => {
    if (!devMode) return
    if (isActive) {
      try {
        // eslint-disable-next-line no-console
        console.debug('[SideBarNavItem] count debug', {
          name: item?.name,
          tid: item?.tid,
          listType: item?.listType,
          ns: listParams?.nameSpace || listParams?.secondaryKey || listParams?.siloNameSpace,
          pk: listParams?.primaryKey,
          loaded: listData?.loaded,
          loading: listData?.loading,
          hasObjects: Array.isArray(listData?.objects),
          objectsLen: Array.isArray(listData?.objects) ? listData.objects.length : undefined,
          badgeNumber,
          searchApplied
        })
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devMode, isActive, badgeNumber, searchApplied, listData, item?.name, item?.tid])

  const showPill = devMode && (isHovered || isPillHovered)

  return (
    <>
      <ListItemStyled
        ref={anchorRef}
        key={`subnav-${index}`}
        data-subnav-index={flatIndex}
        data-subnav-id={item?.tid}
        onClick={() => handleListItemClick(item)}
        onDoubleClick={() => handleListItemDoubleClick(item)}
        onDragOver={e => onDragOver && onDragOver(e)}
        onDragEnter={handleDragEnter}
        onDrop={e => onDrop && onDrop(e)}
        onDragEnd={e => onDragEnd && onDragEnd(e)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        sx={{
          cursor: 'pointer',
          borderLeftColor: isActive ? 'primary.main' : 'transparent',
          backgroundColor:
            isDragging && draggingIndex === flatIndex
              ? 'rgb(115 103 240 / 0.16)'
              : devMode && (isHovered || isPillHovered)
              ? devHandleHoverBg
              : isActive
              ? 'rgba(0, 0, 0, 0.04)'
              : 'transparent',
          paddingRight: '23px',
          '&:hover': {
            backgroundColor: item.name ? (devMode ? devHandleHoverBg : 'primary.light') : 'inherit'
          }
        }}
      >
        {showDragHandle ? (
          <span
            role='button'
            aria-label='Reorder'
            // Custom mouse drag only (no native draggable)
            onMouseDown={e => {
              e.preventDefault()
              e.stopPropagation()
              onHandleMouseDown && onHandleMouseDown()
            }}
            style={{
              position: 'absolute',
              left: -4,
              top: '50%',
              transform: 'translateY(-50%)',
              display: 'flex',
              alignItems: 'center',
              color: 'rgba(0,0,0,0.38)',
              cursor: isDragging ? 'grabbing' : 'grab',
              zIndex: 1
            }}
          >
            <Icon icon='mdi:drag-vertical' style={{ pointerEvents: 'none' }} />
          </span>
        ) : null}
        <ListItemIcon
          sx={{
            color: isActive ? 'primary.main' : 'text.secondary'
          }}
        >
          <Badge badgeContent={hasTicket()} color='error' variant='dot'>
            <Icon icon={item?.icon ?? 'material-symbols:data-object'} />
          </Badge>
        </ListItemIcon>
        <ListItemText
          primary={labelText}
          primaryTypographyProps={{
            noWrap: true,
            sx: { fontWeight: 500, ...(isActive && { color: 'text.secondary' }), width: '80%' }
          }}
        />
        {Array.isArray(item?.tabs) && item.tabs.length > 0 ? (
          <Tooltip title='Has tabs'>
            <Box
              sx={{
                marginTop: '3px',
                marginRight: '-10px',
                display: 'flex',
                alignItems: 'right',
                color: isActive ? 'text.secondary' : 'text.disabled'
              }}
            >
              <Icon icon='ph:tabs-bold' fontSize='26px' />
            </Box>
          </Tooltip>
        ) : null}
        <Box sx={{ position: 'relative', display: 'inline-block' }}>
          {item?.showCount === true ? (
            <ListCountBadge
              listParams={listParams}
              count={Number.isFinite(listData?.count) ? listData.count : undefined}
              loading={isLoading}
              color={item?.badgeColor ?? 'primary'}
              max={item?.maxCount ?? 999}
              offsetY={7.5}
              anchorSize={10}
              pulseOnSearch
              show
            />
          ) : null}
        </Box>
        {/* <Badge badgeContent={itemCount} color="primary" /> */}
      </ListItemStyled>
      {/* Dev-mode external edit pill shown to the right via Popper */}
      <Popper
        open={Boolean(showPill)}
        anchorEl={anchorRef.current}
        placement='right'
        modifiers={[{ name: 'offset', options: { offset: [0, -2] } }]}
        style={{ zIndex: 4102 }}
      >
        <Stack
          direction='row'
          alignItems='center'
          spacing={1}
          sx={{
            height: '35px',
            px: 0.8,
            backgroundColor: devHandleHoverBg,
            borderRadius: 0
          }}
          onMouseEnter={() => setIsPillHovered(true)}
          onMouseLeave={() => setIsPillHovered(false)}
          onClick={e => e.stopPropagation()}
        >
          <Tooltip title='Rename' placement='bottom' slotProps={toolTipSlot}>
            <IconButton color='primary' size='small' sx={devIconButtonSx} onClick={handleRename}>
              <Icon icon='material-symbols:drive-file-rename-outline' fontSize={`${devIconFontSize}px`} />
            </IconButton>
          </Tooltip>
          <Tooltip title='Icon' placement='bottom' slotProps={toolTipSlot}>
            <IconButton color='primary' size='small' sx={devIconButtonSx} onClick={handleChangeIcon}>
              <Icon icon='mdi:shape-outline' fontSize={`${devIconFontSize}px`} />
            </IconButton>
          </Tooltip>
          <Tooltip title='Advanced' placement='bottom' slotProps={toolTipSlot}>
            <IconButton color='primary' size='small' sx={devIconButtonSx} onClick={handleAdvanced}>
              <Icon icon='akar-icons:edit' fontSize={`${devIconFontSize}px`} />
            </IconButton>
          </Tooltip>
          <Tooltip title='Delete' placement='bottom' slotProps={toolTipSlot}>
            <IconButton color='primary' size='small' sx={devIconButtonSx} onClick={handleDelete}>
              <Icon icon='akar-icons:trash-can' fontSize={`${devIconFontSize}px`} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Popper>
    </>
  )
}

// Custom comparator to reduce unnecessary re-renders
function areEqual(prevProps, nextProps) {
  const a = prevProps.item || {}
  const b = nextProps.item || {}

  const keys = [
    'tid',
    'name',
    'icon',
    'showCount',
    'badgeColor',
    'maxCount',
    'listType',
    'primaryKey',
    'secondaryKey',
    'nameSpace',
    'siloNameSpace',
    'siloValue',
    'filterKey',
    'filterValue'
  ]
  for (const k of keys) if (a[k] !== b[k]) return false
  const aHasTabs = Array.isArray(a.tabs) && a.tabs.length > 0
  const bHasTabs = Array.isArray(b.tabs) && b.tabs.length > 0
  if (aHasTabs !== bHasTabs) return false
  if (prevProps.isDragging !== nextProps.isDragging) return false
  if (prevProps.draggingIndex !== nextProps.draggingIndex) return false
  if (prevProps.flatIndex !== nextProps.flatIndex) return false
  if (prevProps.showDragHandle !== nextProps.showDragHandle) return false
  return true
}

export default memo(SideBarNavItem, areEqual)
