export const getStateName = (store, args) => {
  let stateName = args?.stateName
  if (stateName) {
    return stateName
  } else {
    const { common } = store.getState();
    stateName = common?.currentStateName
    return stateName
  }
}

export const getContextStore = (store, args) => {
  let stateName = args?.stateName
  const { common } = store.getState();
  if (stateName) {
    return common.states[stateName]
  } else {
    stateName = common?.currentStateName
    return common.states[stateName]
  }
}
