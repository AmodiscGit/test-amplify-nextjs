import React, { useState, useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { Grid, Typography, Stack, Box, Tab } from '@mui/material'
import TabList from '@mui/lab/TabList'
import TabContext from '@mui/lab/TabContext'
import Icon from 'src/@core/components/icon'

import { useWindowManager, useNamespaceList } from '../s48Hooks/appHooks'
// import ModalEditor from './dialogs/ModalEditor'
import { activeModuleConfig, activeSubnav } from 'src/s48/Store/slices/modules'

import DynamicTable from './tableControls/DynamicTableV2'
import TableSearchBar from './tableControls/DyanicTableSearchBar'
import CustomProjectControl from './CustomProjectControl'
import DoubleClickableArea from './DoubleClickArea'
import AdminProjectControl from './AdminProjectControl'
import WindowThumbComponent from './windows/WindowThumbComponent'
import { useFieldArray } from 'react-hook-form'
import ColumnsBoard from './columns/ColumnsBoard'
import HierarchyBoard from './hierarchy/HierarchyBoard'
import ListCountBadge from '../s48Components/ListCountBadge'

// Label component for tabs that can show a count badge
const ContentTabLabel = ({ baseSubNav, tab }) => {
  // Merge tab onto base subnav to compute list params
  const merged = { ...baseSubNav, ...tab }
  // Build list parameters similar to DynamicTableV2
  const listTypeNorm = merged?.listType === 'nodeLists' ? 'wfNodeLists' : merged?.listType
  const nodeKey = merged?.workflowNodeId ?? merged?.primaryKey
  const listParams = {
    listType: listTypeNorm,
    primaryKey: listTypeNorm === 'wfNodeLists' ? nodeKey : merged?.primaryKey ?? merged?.typeFilter,
    secondaryKey: merged?.secondaryKey,
    siloValue: merged?.primaryKey ?? merged?.siloValue,
    siloNameSpace: merged?.siloNameSpace ?? merged?.nameSpace,
    nameSpace: merged?.nameSpace,
    filterKey: merged?.filterKey,
    filterValue: merged?.filterValue,
    namespace: merged?.nameSpace,
    parentId:
      listTypeNorm === 'parentLists' || listTypeNorm === 'parentIds'
        ? merged?.primaryKey ?? merged?.typeFilter
        : undefined,
    nodeId: listTypeNorm === 'wfNodeLists' ? nodeKey : undefined,
    value: listTypeNorm?.toLowerCase()?.startsWith('silo') ? merged?.primaryKey ?? merged?.siloValue : undefined,
    layer:
      listTypeNorm === 'siloALists'
        ? 'A'
        : listTypeNorm === 'siloBLists'
        ? 'B'
        : listTypeNorm === 'siloCLists'
        ? 'C'
        : listTypeNorm === 'siloDLists'
        ? 'D'
        : listTypeNorm === 'siloELists'
        ? 'E'
        : listTypeNorm === 'siloFLists'
        ? 'F'
        : listTypeNorm === 'siloGLists'
        ? 'G'
        : undefined,
    name: merged?.secondaryKey,
    disableGlobalSearch: merged?.disableGlobalSearch === true
  }

  // Prefer wrappers when listType is discriminated; fall back to useLists
  const { useLists, useListByWorkflowNode } = require('../s48Hooks/appHooks')
  const listData =
    listTypeNorm === 'wfNodeLists'
      ? useListByWorkflowNode({ nodeId: nodeKey, disableGlobalSearch: merged?.disableGlobalSearch === true })
      : useLists(listParams)

  const showCount = tab?.showCount === true
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center' }}>
      <span>{tab?.name}</span>
      {showCount ? (
        <Box sx={{ mt: -2, ml: 7.5 }}>
          <ListCountBadge
            listParams={listParams}
            count={Number.isFinite(listData?.count) ? listData.count : undefined}
            loading={listData?.loading === true || listData?.loaded !== true}
            badgeColorZero={tab?.badgeColorZero}
            badgeColor={tab?.badgeColor}
            color={tab?.badgeColor}
            max={999}
            offsetY={14}
            anchorSize={10}
          />
        </Box>
      ) : null}
    </Box>
  )
}

export const ContentAreaLoader = props => {
  const config = useSelector(activeModuleConfig)
  const subNav = useSelector(activeSubnav)
  const { panelMode, setPanelObId, panelObId } = useWindowManager()

  const metaDataPreload = useNamespaceList({ namespace: 'S48.SYS.METADATA' })

  // useEffect(() => {
  //   console.log(`metaDataPreload`, metaDataPreload)
  // }, [metaDataPreload])

  const boxRef = useRef(null)
  const [tabValue, setTabValue] = useState(subNav?.tabs?.[0]?.key || '')

  useEffect(() => {
    // Reset selected tab when the active subnav changes
    setTabValue(subNav?.tabs?.[0]?.key || '')
  }, [subNav?.tid])

  // Derive the active tab config (if any) and merge onto subNav to form an override for the grid
  const activeTabConfig = Array.isArray(subNav?.tabs)
    ? subNav.tabs.find(t => t?.key === tabValue) || subNav.tabs[0]
    : undefined
  const subnavOverride = activeTabConfig
    ? {
        ...subNav,
        ...activeTabConfig,
        // Ensure contentArea defaults to table for tabs unless explicitly set
        contentArea: (activeTabConfig.contentArea || 'table').toLowerCase()
      }
    : subNav

  if (!subNav) {
    return <Typography sx={{ marginLeft: '10px', marginTop: '10px' }}>Select a sub nav</Typography>
  }

  // Use tab-defined contentArea when present; otherwise respect subnav or default to loading
  const contentType = (
    subnavOverride?.contentArea ||
    subNav?.contentArea ||
    (Array.isArray(subNav?.tabs) ? 'table' : 'loading')
  ).toLowerCase()

  // Main rendering logic
  switch (contentType) {
    case 'table':
      // const TableComponent = selectedColumnDefs ? DynamicTable : ItemsTable
      if (!panelMode) {
        return (
          <Stack sx={{ height: '100%' }}>
            {/* <TableSearchBar /> */}
            {Array.isArray(subNav?.tabs) && subNav.tabs.length > 0 ? (
              <TabContext value={tabValue}>
                <Box sx={{ px: 2, pt: 2 }}>
                  <TabList
                    aria-label='subnav content tabs'
                    variant='scrollable'
                    scrollButtons='auto'
                    onChange={(e, v) => setTabValue(v)}
                  >
                    {subNav.tabs.map(t => (
                      <Tab
                        key={t.key}
                        value={t.key}
                        icon={t.icon ? <Icon icon={t.icon} /> : undefined}
                        iconPosition='start'
                        label={<ContentTabLabel baseSubNav={subNav} tab={t} />}
                        sx={{
                          pr: t.showCount ? 5 : undefined,
                          minWidth: t.showCount ? 120 : 'auto',
                          borderRadius: 1,
                          textTransform: 'none',
                          '&.Mui-selected': theme => ({
                            backgroundColor:
                              theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[200]
                          })
                        }}
                      />
                    ))}
                  </TabList>
                </Box>
              </TabContext>
            ) : null}
            <DynamicTable subnavOverride={subnavOverride} />
            <DoubleClickableArea />
          </Stack>
        )
      } else {
        return (
          <>
            {/* <TableSearchBar /> */}
            <Box sx={{ display: 'flex', height: '100%' }}>
              <Box
                sx={{
                  width: '40%',
                  height: '100%',
                  overflow: 'auto',
                  flexShrink: 0
                }}
                className='grid-container'
              >
                <Stack sx={{ height: '100%' }}>
                  {Array.isArray(subNav?.tabs) && subNav.tabs.length > 0 ? (
                    <TabContext value={tabValue}>
                      <Box sx={{ px: 2, pt: 2 }}>
                        <TabList
                          aria-label='subnav content tabs'
                          variant='scrollable'
                          scrollButtons='auto'
                          onChange={(e, v) => setTabValue(v)}
                        >
                          {subNav.tabs.map(t => (
                            <Tab
                              key={t.key}
                              value={t.key}
                              icon={t.icon ? <Icon icon={t.icon} /> : undefined}
                              iconPosition='start'
                              label={<ContentTabLabel baseSubNav={subNav} tab={t} />}
                              sx={{
                                pr: t.showCount ? 5 : undefined,
                                minWidth: t.showCount ? 120 : 'auto',
                                borderRadius: 1,
                                textTransform: 'none',
                                '&.Mui-selected': theme => ({
                                  backgroundColor:
                                    theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[200]
                                })
                              }}
                            />
                          ))}
                        </TabList>
                      </Box>
                    </TabContext>
                  ) : null}
                  <DynamicTable subnavOverride={subnavOverride} />
                  <DoubleClickableArea />
                </Stack>
              </Box>
              <Box
                ref={boxRef}
                sx={{
                  width: '60%',
                  height: '100%',
                  overflow: 'auto',
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
                className='panel-thumb-container'
              >
                {panelMode && setPanelObId ? <WindowThumbComponent obId={panelObId} allowInteraction={true} /> : null}
              </Box>
            </Box>
          </>
        )
      }

    case 'tree':
      return (
        <>
          {/* {renderModalEditor} */}

          <Typography sx={{ marginLeft: '10px', marginTop: '10px' }}>TREE</Typography>
        </>
      )

    case 'custom':
      return (
        <>
          {/* {renderModalEditor} */}

          <CustomProjectControl {...props} componentName={subNav?.customControl} />
        </>
      )
    case 'admincontrol':
      return (
        <>
          {/* {renderModalEditor} */}

          <AdminProjectControl {...props} componentName={subNav?.customControl} />
        </>
      )
    case 'columns':
      // Kanban-like multi-column list view (no drag/drop)
      return (
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          {/* Optional: could show a search or toolbar here later */}
          <Box sx={{ flex: 1, minHeight: 0 }}>
            <ColumnsBoard subnav={subnavOverride} />
          </Box>
        </Box>
      )
    case 'hierarchy':
      return (
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            <HierarchyBoard subnav={subnavOverride} />
          </Box>
        </Box>
      )
    case 'loading':
    default:
      return (
        <Grid
          item
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'flex-end !important',
            flexGrow: 1
          }}
        >
          <Typography sx={{ marginLeft: '10px', marginTop: '10px' }}>{config?.loadingText ?? '...'}</Typography>
        </Grid>
      )
  }
}

export default ContentAreaLoader
