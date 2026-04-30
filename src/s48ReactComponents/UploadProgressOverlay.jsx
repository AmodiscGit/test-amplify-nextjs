import React from 'react'
import { useSelector } from 'react-redux'
import styles from './UploadProgressOverlay.module.css'

/**
 * UploadProgressOverlay displays a full-screen progress overlay during file uploads
 * Shows actual byte progress from S3 upload events
 */
const UploadProgressOverlay = () => {
  const uploadProgress = useSelector(state => state.uploadProgress || {})
  const { isUploading, percentComplete, currentFile, currentFileIndex, totalFiles, bytesUploaded, totalBytes, message } = uploadProgress

  if (!isUploading) {
    return null
  }

  const displayProgress = Math.min(percentComplete || 0, 100)
  const fileProgressText = totalFiles > 0 ? `${currentFileIndex}/${totalFiles}` : 'Uploading...'
  const formattedBytes = formatFileSize(bytesUploaded)
  const formattedTotal = formatFileSize(totalBytes)

  return (
    <div className={styles.overlay}>
      <div className={styles.container}>
        <div className={styles.content}>
          <h2 className={styles.title}>📤 {message || 'Uploading...'}</h2>
          <p className={styles.fileName}>{currentFile || 'Processing files...'}</p>

          <div className={styles.progressBar}>
            <div className={styles.progressFill} style={{ width: `${displayProgress}%` }} />
          </div>

          <div className={styles.stats}>
            <span className={styles.percentage}>{displayProgress}%</span>
            <span className={styles.fileSize}>
              {formattedBytes} / {formattedTotal}
            </span>
          </div>

          <p className={styles.message}>File {fileProgressText} • Please wait, this may take a few minutes...</p>
        </div>
      </div>
    </div>
  )
}

/**
 * Format bytes to human-readable file size
 */
function formatFileSize(bytes) {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}

export default UploadProgressOverlay
