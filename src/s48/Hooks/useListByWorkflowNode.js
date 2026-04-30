/* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */

import { useWorkflowNodeList } from './useLists'

// Thin wrapper to keep legacy API while delegating to normalized hook.
// Ensures identical behavior to other list hooks (objects dereferenced from store, proxies, etc.).
// Applies global free-text search by default, with optional explicit override via `search`.
export const useListByWorkflowNode = ({
  nodeId,
  forceLoad,
  asRef,
  stateOnly,
  extension,
  search,
  disableGlobalSearch
}) => {
  const loadMode = forceLoad ? 'force' : stateOnly ? 'state' : 'auto'

  // Always call the inner hook to preserve hook ordering across renders. Caller passes search explicitly.
  const list = useWorkflowNodeList({ nodeId, loadMode, asRef, itemExtension: extension, search, disableGlobalSearch })

  // Preserve legacy null return when nodeId is missing after hooks are called
  if (!nodeId) return null
  return list
}
