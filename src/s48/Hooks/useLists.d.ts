// Type declarations for useLists to provide IntelliSense without converting the implementation to TS.
// This file documents the proposed normalized API as well as legacy compatibility.

export type ListTypeNormalized =
  | { listType: 'NAMESPACE'; namespace: string; name?: string }
  | { listType: 'PARENT'; parentId: string; name?: string }
  | { listType: 'PARENT_NAMESPACE'; parentId: string; namespace: string }
  | { listType: 'WORKFLOW_NODE'; nodeId: string }
  | { listType: 'SILO'; layer: 'A' | 'B' | 'C' | 'D'; namespace: string; value: string }

export type UseListsFilter = { key: string; value: any } | ((item: any) => boolean)

export type UseListsBase = {
  loadMode?: 'auto' | 'force' | 'state'
  asRef?: boolean
  filter?: UseListsFilter
  search?: string
  /** When true, the hook will ignore the global search state and only use the explicit `search` (if provided). */
  disableGlobalSearch?: boolean
  itemExtension?: new (obj: any) => unknown
  listName?: string
  debug?: boolean
  caller?: string
}

// Legacy parameters still accepted by current implementation
export type LegacyListType =
  | 'nameSpaceLists'
  | 'nameSpace'
  | 'parentLists'
  | 'parentIds'
  | 'parentListsNameSpace'
  | 'wfNodeLists'
  | 'assignedToLists'
  | 'assignedFromLists'
  | 'siloALists'
  | 'siloBLists'
  | 'siloCLists'
  | 'siloDLists'
  | 'siloELists'
  | 'siloFLists'
  | 'siloGLists'
  | 'none'

export type LegacyUseListsParams = {
  listType: LegacyListType
  primaryKey?: string // deprecated
  secondaryKey?: string // deprecated
  nameSpace?: string // deprecated
  siloNameSpace?: string // deprecated
  siloValue?: string // prefer value in normalized SILO
  forceLoad?: boolean
  stateOnly?: boolean
  asRef?: boolean
  extension?: any // deprecated in favor of itemExtension
  listName?: string
  callerDebug?: string // deprecated in favor of caller
  filterKey?: string
  filterValue?: any
  debugLogs?: boolean // deprecated in favor of debug
  search?: string
  /** When true, the hook will ignore the global search state and only use the explicit `search` (if provided). */
  disableGlobalSearch?: boolean
}

export type NormalizedUseListsParams = ListTypeNormalized & UseListsBase

// Minimal structural type for what useLists returns today. Kept broad intentionally.
export type UseListsReturn = any

/**
 * The runtime hook currently accepts LegacyUseListsParams.
 * Callers may migrate to NormalizedUseListsParams over time for better clarity.
 */
export declare function useLists(
  params: LegacyUseListsParams | (NormalizedUseListsParams & Partial<LegacyUseListsParams>)
): UseListsReturn

// Wrapper hooks for clarity (normalized API)
export declare function useNamespaceList(params: { namespace: string; name?: string } & UseListsBase): UseListsReturn

export declare function useParentList(params: { parentId: string; name?: string } & UseListsBase): UseListsReturn

export declare function useParentNamespaceList(
  params: { parentId: string; namespace: string } & UseListsBase
): UseListsReturn

export declare function useWorkflowNodeList(params: { nodeId: string } & UseListsBase): UseListsReturn

export declare function useSiloList(
  params: { layer?: 'A' | 'B' | 'C' | 'D'; namespace: string; value: string } & UseListsBase
): UseListsReturn

// Ref variants: identical params but always request reference-backed lists
export declare function useNamespaceListRef(params: { namespace: string; name?: string } & UseListsBase): UseListsReturn

export declare function useParentListRef(params: { parentId: string; name?: string } & UseListsBase): UseListsReturn

export declare function useParentNamespaceListRef(
  params: { parentId: string; namespace: string } & UseListsBase
): UseListsReturn

export declare function useWorkflowNodeListRef(params: { nodeId: string } & UseListsBase): UseListsReturn

export declare function useSiloListRef(
  params: { layer?: 'A' | 'B' | 'C' | 'D'; namespace: string; value: string } & UseListsBase
): UseListsReturn
