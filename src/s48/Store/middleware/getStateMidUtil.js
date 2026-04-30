export const getStateParams = (store, action) => {
  const state = store.getState()
  const { dispatch } = store
  const { common } = state
  //const user = common.user
  const params = action.meta.arg
  let stateName = params?.stateName ?? common.currentStateName
  if (!stateName) { throw new Error(`stateName is required for `, action.type) }
  const thisState = common.states[stateName]
  //logFuncs.logd(action.type, `Started params:`, params)
  if (!thisState) { throw new Error(`state is not initialized for state with name`, stateName) }
  return { params, state, thisState, common, dispatch, stateName }
}
