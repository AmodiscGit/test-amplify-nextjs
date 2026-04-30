/* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */
import { useSiloList } from './useLists'

// Thin wrappers that delegate to normalized useSiloList so counts reflect filters/search automatically.
// Always call inner hook to preserve hook ordering; return null after if required keys are missing.
const makeSiloHook = siloLetter => {
  return ({ nameSpace, siloValue, forceLoad, asRef, stateOnly, extension, search, disableGlobalSearch }) => {
    const loadMode = forceLoad ? 'force' : stateOnly ? 'state' : 'auto'
    const layer = String(siloLetter).toUpperCase()
    const list = useSiloList({
      layer,
      namespace: nameSpace,
      value: siloValue,
      loadMode,
      asRef,
      itemExtension: extension,
      search,
      disableGlobalSearch
    })
    if (!nameSpace || !siloValue) return null
    return list
  }
}

export const useListBySiloA = makeSiloHook('A')
export const useListBySiloB = makeSiloHook('B')
export const useListBySiloC = makeSiloHook('C')
export const useListBySiloD = makeSiloHook('D')
export const useListBySiloE = makeSiloHook('E')
export const useListBySiloF = makeSiloHook('F')
export const useListBySiloG = makeSiloHook('G')
