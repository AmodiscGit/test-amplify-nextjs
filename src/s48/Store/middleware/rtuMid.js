import chalk from 'chalk'
import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import { logd, loge } from './helperFuncs/logFuncs'
import * as objectStoreFuncs from 'src/s48/Store/slices/objects'
import * as moduleStoreFuncs from 'src/s48/Store/slices/modules'
import { setMetaData } from 'src/s48/Store/slices/metaData'
import { handleObjectEmissionLists } from 'src/s48/Store/slices/lists'
import { emitterWorkerServiceInst } from 'src/s48/Core/s48WorkerServices/workerServices'
import { gqlAPIGetAbilities } from 'src/s48/Core/s48GQL/gqlAPI'
import { setAuthenticatedUser } from 'src/s48/Store/slices/securityStore'
import { setLastEmit, addWatcherState, removeWatcherState } from 'src/s48/Store/slices/rtu'
import { emitToastMessage } from 'src/s48/Admin/s48Emitters/toastEmitters'

// Enable verbose diagnostics based on env/localStorage, same as objectsMid
const enableDebug = (() => {
  try {
    if (typeof window !== 'undefined') {
      const v = window?.localStorage?.getItem('S48_VERBOSE')
      if (v) return v === '1' || v === 'true' || v === 'yes'
    }
  } catch {}
  const env = (typeof process !== 'undefined' && process?.env?.NEXT_PUBLIC_S48_VERBOSE) || ''
  return env === '1' || env === 'true' || env === 'yes'
})()

const log = (action, message, object) => {
  if (enableDebug) {
    logd(action, message, object)
  }
}

// Derive a namespace string from an obId when possible
const deriveNameSpaceFromObId = obId => {
  if (!obId || typeof obId !== 'string') return null
  const parts = obId.split('||')
  if (parts.length > 1) {
    // Special case: METADATA||<NameSpace>
    if (parts[0] === 'METADATA' && parts[1]) return parts[1]
    return parts[0]
  }
  return null
}

// Determine whether an abilities refresh is required for a given emit
const shouldRefreshAbilities = ({ ns, obId, currentUserId }) => {
  const isRoleNs =
    ns === 'S48.SYS.SECURITY.ROLES.ROLE' || (typeof obId === 'string' && obId.includes('S48.SYS.SECURITY.ROLES.ROLE'))

  let isCurrentUserEdit = false
  const looksLikeUser =
    ns === 'S48.SYS.SECURITY.USERS.USER' || (typeof obId === 'string' && obId.includes('S48.SYS.SECURITY.USERS.USER'))
  if (looksLikeUser && currentUserId) {
    // Match exact id or common obId pattern <NS>||<id>
    isCurrentUserEdit = obId === currentUserId || (typeof obId === 'string' && obId.endsWith(`||${currentUserId}`))
  }

  return isRoleNs || isCurrentUserEdit
}

// Refresh abilities and notify both Redux and AuthContext/UX
const refreshAbilities = async (store, reason = 'unknown') => {
  const { dispatch, getState } = store
  const { securityStore } = getState()
  const currentUser = securityStore?.user || null
  const newAbilities = await gqlAPIGetAbilities({ resetCache: true })
  console.log(chalk.bgGreenBright(`AUTHCONTEXT: refreshed user abilities (${reason})`), newAbilities)
  try {
    // Update redux snapshot for non-React consumers
    dispatch(setAuthenticatedUser({ user: currentUser, abilitiesArray: newAbilities }))
  } catch {}
  try {
    // Notify AuthContext (in React) to rebuild CASL Ability
    if (typeof window !== 'undefined' && typeof window?.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('s48:abilitiesUpdated', { detail: { rules: newAbilities } }))
    }
  } catch {}
  try {
    // Inform user via toast that their status/permissions have updated
    const userName = (currentUser?.name || currentUser?.userName || '').trim() || null
    emitToastMessage('Your permissions have been updated.', null, null, userName, 5000, 'success', 'abilities-updated')
  } catch {}
}

// Centralized helper to decide and perform abilities refresh for local/remote emits
const refreshAbilitiesIfNeeded = async (store, emitData, origin = 'unknown') => {
  try {
    console.log(chalk.bgBlueBright(`RTU: checking if abilities refresh is needed (${origin})`), emitData)
    const obId = emitData?.obId || emitData?.object?.obId || ''
    // Resolve namespace from: payload object -> cached object -> obId derivation
    const state = store.getState()
    const ns =
      emitData?.object?.nameSpace ||
      state?.objects?.objectData?.[obId]?.nameSpace ||
      deriveNameSpaceFromObId(obId) ||
      ''

    const currentUserId = state?.securityStore?.user?.id || state?.securityStore?.user?.sub || null
    if (shouldRefreshAbilities({ ns, obId, currentUserId })) {
      log('rtu/abilities', `Refreshing abilities due to ${origin} emit`, { ns, obId })
      await refreshAbilities(store, origin)
    }
  } catch (e) {
    loge('rtu/abilities', `Error checking/refreshing abilities (${origin})`, e?.message)
  }
}

// Resolve and apply module updates for emits
const applyModuleEmit = async (dispatch, getState, emitData) => {
  try {
    const state = getState()
    const objects = state.objects
    const obId = emitData?.obId || emitData?.object?.obId
    if (!obId) return

    let modObj = emitData?.object || objects?.objectData?.[obId]
    if (!modObj || modObj?.nameSpace === 'S48.SYS.MODULE') {
      const refreshed = await gqlAPI.gqlAPIGetById(obId, false, true, true)
      modObj = refreshed?.object || modObj
    }
    if (modObj?.nameSpace === 'S48.SYS.MODULE') {
      dispatch(moduleStoreFuncs.updateModule({ object: modObj }))
    }
  } catch (e) {
    loge('applyModuleEmit', 'Failed to apply module emit', e?.message)
  }
}

const metaDataUpdate = async (dispatch, obId, objectIn) => {
  log('metaDataUpdate', `START`, { obId, hasObject: !!objectIn })
  const parts = obId.split('||')
  let metaDataObj = objectIn
  if (!objectIn) {
    log('metaDataUpdate', `FETCH_FROM_SERVER`, { obId })
    const objectQuery = await gqlAPI.gqlAPIGetById(obId, false, true, true)
    metaDataObj = objectQuery.object
  }
  if (parts.length > 1 && parts[1]) {
    const extractedNameSpace = parts[1]
    const { makeMetaDataObjectFromData } = await import('src/s48/Core/s48MetaData/metaDataManager')
    const metaData = makeMetaDataObjectFromData(metaDataObj)
    log('metaDataUpdate', 'BUILT_METADATA', { nameSpace: extractedNameSpace, vid: metaData?.vid })
    dispatch(setMetaData({ nameSpace: extractedNameSpace, data: metaData }))
    log('metaDataUpdate', 'DISPATCHED_setMetaData', { nameSpace: extractedNameSpace, vid: metaData?.vid })
  } else {
    console.error('Invalid namespace format:', metaDataObj?.nameSpace)
  }
}

const handleLocalEmit = async (store, action) => {
  log(action.type, `handleLocalEmit(received)`, action.meta.arg)
  try {
    const { dispatch } = store
    const emitData = action.meta.arg?.emitData
    const objectIn = emitData?.object

    log(action.type, 'LOCAL_EMIT summary', {
      obId: emitData?.obId || objectIn?.obId,
      vid: emitData?.vid || objectIn?.vid,
      nameSpace: objectIn?.nameSpace,
      eventType: emitData?.eventType || 'unknown',
      origin: 'local'
    })

    if (objectIn?.nameSpace === 'S48.SYS.METADATA') {
      log(action.type, `METADATA: handleLocalEmit updating module`, {
        obId: objectIn?.obId,
        vid: objectIn?.vid,
        nameSpace: objectIn?.nameSpace
      })
      log(action.type, `METADATA: handleLocalEmit properties size`, {
        length: typeof objectIn?.properties === 'string' ? objectIn?.properties?.length : undefined,
        hasProps: !!objectIn?.properties
      })
      await metaDataUpdate(dispatch, objectIn.obId, objectIn)
    }

    await applyModuleEmit(dispatch, store.getState, emitData)

    dispatch(handleObjectEmissionLists({ emitData }))

    // If the emit affected security user/roles, refresh abilities
    await refreshAbilitiesIfNeeded(store, emitData, 'local')

    // Record last emit in rtu slice
    try {
      dispatch(
        setLastEmit({
          origin: 'local',
          obId: emitData?.obId || objectIn?.obId,
          vid: emitData?.vid || objectIn?.vid,
          nameSpace: objectIn?.nameSpace,
          eventType: emitData?.eventType || 'unknown',
          at: Date.now()
        })
      )
    } catch {}
  } catch (error) {
    loge(action.type, 'rtuMid', error.message)
  }
}

const handleRemoteEmit = async (store, action) => {
  try {
    const { dispatch } = store
    const { objects } = store.getState()
    log(action.type, `handleRemoteEmit(existing objects)`, { count: Object.keys(objects?.objectData || {}).length })
    const emitData = action.meta.arg?.emitData
    const objectIn = emitData?.object
    log(action.type, `handleRemoteEmit emitData`, {
      obId: emitData?.obId,
      vid: emitData?.vid,
      nameSpace: emitData?.object?.nameSpace,
      eventType: emitData?.eventType || 'unknown',
      origin: 'remote'
    })
    const obIdIn = emitData?.obId
    const vidIn = emitData?.vid
    if (!obIdIn) return

    const existingObj = objects.objectData[obIdIn]
    if (existingObj) {
      log(action.type, `Remotely edited object is in the local state!`, {
        obId: existingObj?.obId,
        vid: existingObj?.vid
      })
      if (existingObj.vid !== vidIn) {
        log(action.type, `Version mismatch -> refresh from server`, { localVid: existingObj.vid, remoteVid: vidIn })
        try {
          const refreshed = await gqlAPI.gqlAPIGetById(obIdIn, false, true, true)
          if (refreshed?.statusCode === 200 && refreshed?.object) {
            log(action.type, `Refreshed object received`, { obId: obIdIn, vid: refreshed?.object?.vid })
            dispatch(objectStoreFuncs.updateObject({ data: refreshed.object }))
          } else {
            await dispatch(objectStoreFuncs.loadObject({ obId: obIdIn, forceLoad: true }))
          }
        } catch (e) {
          await dispatch(objectStoreFuncs.loadObject({ obId: obIdIn, forceLoad: true }))
        }
      }
    }

    await applyModuleEmit(dispatch, store.getState, emitData)
    dispatch(handleObjectEmissionLists({ emitData }))
    if (obIdIn.indexOf('METADATA||') === 0) {
      log(action.type, `handleRemoteEmit updating metadata`, { obId: obIdIn })
      await metaDataUpdate(dispatch, obIdIn, null)
    }

    // If the emit affected security user/roles, refresh abilities
    await refreshAbilitiesIfNeeded(store, emitData, 'remote')

    // Record last emit in rtu slice
    try {
      dispatch(
        setLastEmit({
          origin: 'remote',
          obId: obIdIn,
          vid: vidIn,
          nameSpace: emitData?.object?.nameSpace,
          eventType: emitData?.eventType || 'unknown',
          at: Date.now()
        })
      )
    } catch {}
  } catch (error) {
    loge(action.type, 'rtuMid', error.message)
  }
}

const handleImWatching = async (store, action) => {
  const obId = action.meta.arg?.obId ?? action.meta.arg?.data
  emitterWorkerServiceInst.emitUserWatchLocalEvent(obId, 'User has started to watch this document', 'watch')
  // Optimistically reflect watcher in rtu state for local user
  try {
    const { securityStore } = store.getState()
    const me = securityStore?.user || securityStore?.currentUser || {}
    store.dispatch(
      addWatcherState({
        obId,
        user: { id: me?.id || me?.sub || 'me', name: me?.name || me?.username || 'Me', timeStamp: Date.now() }
      })
    )
  } catch {}
}

const handleImLeaving = async (store, action) => {
  const obId = action.meta.arg?.obId ?? action.meta.arg?.data
  emitterWorkerServiceInst.emitUserWatchLocalEvent(obId, 'User has closed this document', 'leave')
  // Optimistically remove local user from watchers
  try {
    const { securityStore } = store.getState()
    const me = securityStore?.user || securityStore?.currentUser || {}
    const id = me?.id || me?.sub || 'me'
    store.dispatch(removeWatcherState({ obId, userId: id }))
  } catch {}
}

export const rtuMid = store => next => async action => {
  switch (action.type) {
    case 'rtu/imWatching/pending':
      await handleImWatching(store, action)
      break
    case 'rtu/imLeaving/pending':
      await handleImLeaving(store, action)
      break
    case 'rtu/processLocalEmit/pending':
      await handleLocalEmit(store, action)
      break
    case 'rtu/processRemoteEmit/pending':
      await handleRemoteEmit(store, action)
      break
    default:
      break
  }
  return next(action)
}
