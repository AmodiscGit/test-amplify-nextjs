import { cloneDeep } from 'lodash'
import { logw, loge, logd } from './helperFuncs/logFuncs'

import * as workflowStoreFuncs from 'src/s48/Store/slices/workflow'
import { saveObject } from 'src/s48/Store/slices/objects'

import { parseTemplate } from 'src/s48/Utilities/templateStringParser'
import { executeCreate } from './dynamicActions/create'
import { executeTransform } from './dynamicActions/transform'
import { seedRegisteredUserExecution } from './dynamicActions/seedRegisterUser'
import * as objectStoreFuncs from 'src/s48/Store/slices/objects'

export const dynamicActionsMid = store => next => async action => {
  if (action.type === 'appGlobal/handleDynamicAction/pending') {
    try {
      const { dispatch } = store
      const params = action.meta.arg
      const { dynamicAction, object: objectIn, parentId } = params
      const object = objectIn ?? dynamicAction?.object
      logd(action.type, 'params', params)

      // Define handlers for each action type
      const actionHandlers = {
        create: async () => {
          await handleCreate({
            object,
            parentId,
            dynamicAction,
            params,
            dispatch,
            isChild: false
          })
        },
        createChild: async () => {
          if (!parentId) {
            loge(action.type, 'Cannot create a child when the parentId is null')
            return
          }
          await handleCreate({
            object,
            parentId,
            dynamicAction,
            params,
            dispatch,
            isChild: true
          })
        },
        transform: async () => {
          //on existing object
          //TODO: update to windows
          const transformResult = await executeTransform(object, dynamicAction)
          logd(action.type, 'Transform', transformResult)
          if (transformResult?.transformedObject) {
            dispatch(saveObject({ object: transformResult.transformedObject }))
          }
          if (transformResult?.otherTransforms?.length) {
            for (const obj of transformResult.otherTransforms) {
              dispatch(saveObject({ object: obj }))
            }
          }
        },
        archive: async () => {
          logd(action.type, 'Archive!')
          // Implement archive logic here
        },
        duplicate: async () => {
          // Implement duplicate logic here
        },
        move: async () => {
          // Implement move logic here
        },
        invokeWorkflow: async () => {
          dispatch(workflowStoreFuncs.initializeWorkflow({ data: dynamicAction }))
        },
        wf_setnode: async () => {
          // Implement wf_setnode logic here
        },
        default: async () => {
          logw(action.type, `handleDynamicAction, the action ${dynamicAction?.action} is not supported`)
        },
        seedRegisterUser: async () => {
          console.log(`seedRegisterUser action`, params)
          const foo = await seedRegisteredUserExecution({ ...params })
          //logd(action.type, `handleDynamicAction, the action ${dynamicAction?.action} is not implemented`)
        },
        generatemetadata: async () => {
          // For now, just log that Generate Metadata was invoked.
          // We'll wire this to the real generator in a follow-up.
          console.log('[dynamicActionsMid] generatemetadata invoked', {
            nameSpace: object?.nameSpace,
            object,
            params
          })
          try {
            // Normalize namespace for safety; creation logic in middleware will handle existence checks.
            const ns = (object?.nameSpace || '').split('>>')[0]
            if (!ns) {
              loge('dynamicActionsMid', 'generatemetadata missing object.nameSpace')
              return
            }
            await dispatch(
              objectStoreFuncs.createMetaData({
                object: { ...object, nameSpace: ns },
                openWindow: true
              })
            )
          } catch (e) {
            loge('dynamicActionsMid', 'generatemetadata error', e?.message)
          }
        }
      }

      // Execute the handler for the given action
      const handler = actionHandlers[dynamicAction?.action] || actionHandlers.default
      await handler()
    } catch (error) {
      loge(action.type, 'Error', error.message)
    }
  }

  return next(action)
}

// Helper function to handle create and createChild actions
const handleCreate = async ({ object, parentId, dynamicAction, params, dispatch, isChild }) => {
  console.log('handleCreate', { object, parentId, dynamicAction, params, isChild })
  try {
    let objectTemplate = cloneDeep(dynamicAction?.object ?? object)

    // Use the current object as the primary data scope for template parsing
    // so placeholders like ${obId} and ${chaptername} resolve correctly.
    // Fallback to params only if object context is missing.
    const dataForTemplate = object ?? params?.object ?? params
    const parsedTemplate = parseTemplate(objectTemplate, dataForTemplate)

    const finalObject = typeof parsedTemplate === 'string' ? JSON.parse(parsedTemplate) : parsedTemplate

    // Ensure parentId override when createChild explicitly passes it
    if (parentId) {
      finalObject.parentId = parentId
    }

    // Sanitize identity fields so the open window object cannot interfere beyond templating
    const sanitizedObject = { ...finalObject }
    if (typeof sanitizedObject.obId === 'string' && sanitizedObject.obId.trim() === '') {
      delete sanitizedObject.obId
    }
    // Never forward transient identity/version fields from templates
    delete sanitizedObject.vid
    delete sanitizedObject.prvid
    delete sanitizedObject.hash

    console.log('handleCreate finalObject (sanitized)', sanitizedObject)
    await executeCreate(sanitizedObject, dynamicAction, dispatch, isChild)
  } catch (error) {
    loge('handleCreate', 'Error converting template back to object', error.message)
  }
}
