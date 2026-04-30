import { useCallback, useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { getUrl } from 'aws-amplify/storage'

import {
  listFiles as listFilesThunk,
  deleteFile as deleteFileThunk,
  initiateUploadProcessor as initiateUploadProcessorThunk
} from 'src/s48/FileStorage/store/fileStore'

/**
 * useFileStore
 * A handy hook to work with the fileStore slice by object and fileGroup.
 *
 * Contract:
 * - inputs: { obId: string|number, fileGroup: string, autoFetch?: boolean }
 * - outputs: files[], loading, completeWaiting, uploadingCount,
 *            refresh(), remove(file|fileKey), startUpload(files, object?, propMetaData?),
 *            getImageSrc(file), fileListKey, mainImageSrc
 */
export default function useFileStore({ obId, fileGroup, autoFetch = true }) {
  const dispatch = useDispatch()
  const fileListKey = useMemo(() => {
    const key = (fileGroup || '').toUpperCase()
    return `${obId}|${key}`
  }, [obId, fileGroup])

  const files = useSelector(state => state?.fileStore?.fileLists?.[fileListKey] || [])
  const completeWaiting = useSelector(
    state => state?.fileStore?.fileStatus?.[fileListKey]?.completeWaiting ?? false
  )
  const uploadingCount = useSelector(state => state?.fileStore?.uploadingFileCount?.[obId] || 0)

  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!obId || !fileGroup) return
    setLoading(true)
    try {
      // unwrap will throw if rejected; not strictly required but nice for control
      await dispatch(listFilesThunk({ obId, fileGroup })).unwrap?.()
    } catch (_) {
      // swallow, caller can inspect Problems console
    } finally {
      setLoading(false)
    }
  }, [dispatch, obId, fileGroup])

  useEffect(() => {
    if (!autoFetch) return
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [obId, fileGroup, autoFetch])

  const remove = useCallback(
    async fileOrKey => {
      const fileKey = typeof fileOrKey === 'string' ? fileOrKey : fileOrKey?.fileKey
      if (!fileKey) return
      try {
        await dispatch(
          deleteFileThunk({ fileKey, fileProcessorId: fileListKey })
        ).unwrap?.()
      } catch (_) {
        // swallow
      }
    },
    [dispatch, fileListKey]
  )

  const startUpload = useCallback(
    async (filesToUpload, object, propMetaData) => {
      if (!filesToUpload || filesToUpload.length === 0) return

      // Be flexible: allow caller to omit object/propMetaData if they match this hook's key
      const safeObject = object || { obId }
      const safePropMeta = propMetaData || { key: fileGroup }

      try {
        await dispatch(
          initiateUploadProcessorThunk({ files: Array.from(filesToUpload), object: safeObject, propMetaData: safePropMeta })
        ).unwrap?.()
      } catch (_) {
        // swallow
      }
    },
    [dispatch, obId, fileGroup]
  )

  const getImageSrc = useCallback(file => {
    if (!file) return ''
    // Try common fields that may carry a usable URL
    return (
      file.fileUrl ||
      file.url ||
      file.publicUrl ||
      file.signedUrl ||
      file.key ||
      file.fileKey ||
      ''
    )
  }, [])

  // Generate a signed URL for a given file key using Amplify Storage v6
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

  const mainImageSrc = useMemo(() => (files?.length ? getImageSrc(files[0]) : ''), [files, getImageSrc])

  return {
    files,
    loading,
    completeWaiting,
    uploadingCount,
    refresh,
    remove,
    startUpload,
    getImageSrc,
    getFileUrl,
    fileListKey,
    mainImageSrc
  }
}
