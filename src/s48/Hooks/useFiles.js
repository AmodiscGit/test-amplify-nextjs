/* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */
import { useCallback, useMemo } from 'react'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import { getUrl } from 'aws-amplify/storage'

// File storage store thunks
import {
  listFiles,
  initiateUploadProcessor,
  deleteFile as deleteFileThunk,
  clearProcessor,
  clearAllProcessors
} from 'src/s48/FileStorage/store/fileStore'

/**
 * useFiles
 * Lightweight hook to work with file storage for a specific object and group.
 *
 * Contract
 * - Inputs: obId (string), fileGroup (string)
 * - State: files (array), isUploading (bool), status (object), uploadCount (number|undefined)
 * - Actions: refresh(), uploadFiles(files[]), removeFile(fileKey), clear(), clearAll(), getFileUrl(fileKey)
 */

// Stable references to prevent infinite re-renders
const EMPTY_ARRAY = []
const EMPTY_OBJECT = {}

export const useFiles = (obId, fileGroup) => {
  const dispatch = useDispatch()

  const fileProcessorId = useMemo(() => {
    if (!obId || !fileGroup) return null
    return `${obId}|${String(fileGroup).toUpperCase()}`
  }, [obId, fileGroup])

  // Memoized selectors that return stable references
  const files = useSelector(state => {
    if (!fileProcessorId) return EMPTY_ARRAY
    const result = state?.fileStore?.fileLists?.[fileProcessorId]
    return Array.isArray(result) ? result : EMPTY_ARRAY
  }, shallowEqual)
  
  const processor = useSelector(state =>
    fileProcessorId ? (state?.fileStore?.uploadProcessors?.[fileProcessorId] || null) : null
  )
  
  const status = useSelector(state => {
    if (!fileProcessorId) return EMPTY_OBJECT
    const result = state?.fileStore?.fileStatus?.[fileProcessorId]
    return result && typeof result === 'object' ? result : EMPTY_OBJECT
  }, shallowEqual)
  
  const uploadCount = useSelector(state =>
    obId ? state?.fileStore?.uploadingFileCount?.[obId] : undefined
  )

  const isUploading = Boolean(processor?.isUploading)

  // Actions
  const refresh = useCallback(() => {
    if (!obId || !fileGroup) return
    dispatch(listFiles({ obId, fileGroup }))
  }, [dispatch, obId, fileGroup])

  const uploadFiles = useCallback(
    filesToUpload => {
      if (!obId || !fileGroup || !Array.isArray(filesToUpload) || filesToUpload.length === 0) return
      // Minimal propMetaData is fine for processor
      return dispatch(
        initiateUploadProcessor({ object: { obId }, propMetaData: { key: fileGroup }, files: filesToUpload })
      )
    },
    [dispatch, obId, fileGroup]
  )

  const removeFile = useCallback(
    fileKey => {
      if (!fileProcessorId || !fileKey) return
      return dispatch(deleteFileThunk({ fileKey, fileProcessorId }))
    },
    [dispatch, fileProcessorId]
  )

  const clear = useCallback(() => {
    if (!fileProcessorId) return
    return dispatch(clearProcessor({ processorId: fileProcessorId }))
  }, [dispatch, fileProcessorId])

  const clearAll = useCallback(() => dispatch(clearAllProcessors()), [dispatch])

  const getFileUrl = useCallback(async (fileKey, opts = { expiresIn: 3600 }) => {
    try {
      if (!fileKey) return null
      const path = fileKey.startsWith('public/') ? fileKey : `public/${fileKey}`
      const { url } = await getUrl({ path, options: { ...opts, validateObjectExistence: true } })
      return url?.toString?.() || String(url)
    } catch (e) {
      return null
    }
  }, [])

  return {
    // identifiers
    obId,
    fileGroup,
    fileProcessorId,
    // state
    files,
    processor,
    isUploading,
    status,
    uploadCount,
    // actions
    refresh,
    uploadFiles,
    removeFile,
    clear,
    clearAll,
    getFileUrl
  }
}

export default useFiles
