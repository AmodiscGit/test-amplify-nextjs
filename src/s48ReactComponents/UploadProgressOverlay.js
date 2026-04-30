import React, { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'

const UploadProgressOverlay = () => {
  const uploadProgress = useSelector(state => state?.uploadProgress)
  const lastUpdateRef = useRef(null)

  // Log every state update
  useEffect(() => {
    if (uploadProgress?.isUploading) {
      const now = performance.now()
      const timeSinceLastUpdate = lastUpdateRef.current ? (now - lastUpdateRef.current).toFixed(1) : 'first'
      // console.log(`  📊 [UploadProgressOverlay] Update: ${uploadProgress.percentComplete}% - ${uploadProgress.currentFile} (${timeSinceLastUpdate}ms since last)`, uploadProgress)
      lastUpdateRef.current = now
    }
  }, [uploadProgress])

  if (!uploadProgress?.isUploading) {
    return null
  }

  const { currentFile, percentComplete, message, currentFileIndex, totalFiles } = uploadProgress

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 40,
        left: '50%',
        transform: 'translateX(-50%)',
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        color: '#fff',
        padding: '20px 30px',
        borderRadius: '8px',
        zIndex: 999999,
        minWidth: '400px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
        backdropFilter: 'blur(10px)',
      }}
    >
      {/* File name */}
      <div
        style={{
          fontSize: '14px',
          fontWeight: '600',
          marginBottom: '12px',
          color: '#e0e0e0',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
    {currentFile || 'Uploading...'}
      </div>

      {/* File counter */}
      <div
        style={{
          fontSize: '12px',
          color: '#b0b0b0',
          marginBottom: '8px',
        }}
      >
        File {currentFileIndex} of {totalFiles}
      </div>

      {/* Progress bar background */}
      <div
        style={{
          width: '100%',
          height: '8px',
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '4px',
          overflow: 'hidden',
          marginBottom: '10px',
        }}
      >
        {/* Progress bar fill */}
        <div
          style={{
            width: `${Math.min(percentComplete, 100)}%`,
            height: '100%',
            backgroundColor: '#4CAF50',
            transition: 'width 0.3s ease',
            borderRadius: '4px',
            boxShadow: '0 0 10px rgba(76, 175, 80, 0.5)',
          }}
        />
      </div>

      {/* Percentage and message */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '12px',
          color: '#b0b0b0',
        }}
      >
        <span>{message}</span>
        <span style={{ fontWeight: '600', color: '#4CAF50' }}>{percentComplete}%</span>
      </div>
    </div>
  )
}

export default UploadProgressOverlay
