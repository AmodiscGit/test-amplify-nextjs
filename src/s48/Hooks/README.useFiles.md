# useFiles Hook

A lightweight hook that surfaces common file storage operations for a given object (obId) and file group.

Usage

```jsx
import { useFiles } from 'src/s48/Hooks/useFiles'

function Example({ formObject, prop }) {
  const { files, isUploading, uploadFiles, removeFile, refresh, getFileUrl } = useFiles(formObject.obId, prop.key)

  // Upload
  const onUpload = filesToUpload => uploadFiles(filesToUpload)

  // Delete
  const onDelete = fileKey => removeFile(fileKey).then(refresh)

  // URL
  const makeUrl = async fileKey => await getFileUrl(fileKey)

  return null
}
```

API

- files: array of file metadata
- isUploading: boolean
- status: object (e.g., { completeWaiting: boolean })
- uploadCount: number per obId
- refresh(): list files for obId|fileGroup
- uploadFiles(files[]): queue upload and attach on complete
- removeFile(fileKey): delete and update store
- clear(): clear this processor from store
- clearAll(): clear all processors
- getFileUrl(fileKey, opts?): returns a signed URL (uses Amplify Storage v6)

Notes

- The hook depends on the fileStore slice in src/s48/FileStorage/store/fileStore
- Keys are normalized with a public/ prefix when requesting signed URLs
