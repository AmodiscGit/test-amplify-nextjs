import { useMemo } from 'react'

export const useListParamsFromConfig = cfg => {
  return useMemo(() => {
    if (!cfg) return {}
    const listTypeNorm = cfg?.listType === 'nodeLists' ? 'wfNodeLists' : cfg?.listType
    const nodeKey = cfg?.workflowNodeId ?? cfg?.primaryKey
    return {
      listType: listTypeNorm,
      primaryKey: listTypeNorm === 'wfNodeLists' ? nodeKey : cfg?.primaryKey ?? cfg?.typeFilter,
      secondaryKey: cfg?.secondaryKey,
      siloValue: cfg?.primaryKey ?? cfg?.siloValue,
      siloNameSpace: cfg?.siloNameSpace ?? cfg?.nameSpace,
      nameSpace: cfg?.nameSpace,
      filterKey: cfg?.filterKey,
      filterValue: cfg?.filterValue,
      namespace: cfg?.nameSpace,
      parentId:
        listTypeNorm === 'parentLists' || listTypeNorm === 'parentIds' ? cfg?.primaryKey ?? cfg?.typeFilter : undefined,
      nodeId: listTypeNorm === 'wfNodeLists' ? nodeKey : undefined,
      value: listTypeNorm?.toLowerCase()?.startsWith('silo') ? cfg?.primaryKey ?? cfg?.siloValue : undefined,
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
      name: cfg?.secondaryKey,
      disableGlobalSearch: cfg?.disableGlobalSearch === true
    }
  }, [cfg])
}

export default useListParamsFromConfig
