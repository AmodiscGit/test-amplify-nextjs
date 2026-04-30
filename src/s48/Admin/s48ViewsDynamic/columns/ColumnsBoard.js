import React from 'react'
import { Box } from '@mui/material'
import { useLists, useListByWorkflowNode } from '../../s48Hooks/appHooks'
import ColumnPanel from './ColumnPanel'
import useListParamsFromConfig from '../hooks/useListParamsFromConfig'

const ColumnsBoard = ({ subnav }) => {
  const columns = Array.isArray(subnav?.columns) ? subnav.columns : []

  return (
    <Box sx={{ display: 'flex', gap: 2, px: 2, py: 2, overflowX: 'auto', height: '100%' }}>
      {columns.map(col => {
        const params = useListParamsFromConfig({ ...subnav, ...col })
        const listData =
          params.listType === 'wfNodeLists'
            ? useListByWorkflowNode({ nodeId: params.nodeId, disableGlobalSearch: params.disableGlobalSearch })
            : useLists(params)
        const items = Array.isArray(listData?.objects) ? listData.objects : listData || []
        const loading = listData ? listData?.loading === true || listData?.loaded !== true : false
        const count = Array.isArray(items) ? items.length : 0
        return (
          <ColumnPanel
            key={col.key}
            title={col.name}
            icon={col.icon}
            items={items}
            sortKey={col.sortKey}
            count={count}
            loading={loading}
            headerColor={col?.headerColor || col?.color || subnav?.headerColor}
            disableAutoCollapse={col?.disableAutoCollapse === true}
          />
        )
      })}
    </Box>
  )
}

export default ColumnsBoard
