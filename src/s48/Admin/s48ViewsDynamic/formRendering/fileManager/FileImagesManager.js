// React
import { Fragment, useEffect, useMemo, useRef, useState, useCallback } from 'react'

// MUI
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Alert from '@mui/material/Alert'
import Switch from '@mui/material/Switch'
import FormGroup from '@mui/material/FormGroup'
import FormControlLabel from '@mui/material/FormControlLabel'

// Icons
import Icon from 'src/@core/components/icon'

// Dropzone
import { useDropzone } from 'react-dropzone'

// Files hook
import { useFiles } from 'src/s48/Hooks/useFiles'

// Reuse dialogs
import FileManagerDownloadDialog from './FileManagerDownloadDialog'
import FileValidationErrors from './FileValidationErrors'
import FileListProcessing from './FileProcessingList'

// Dev HOC for drag handle + drop zones
import inputBase from '../hocs/InputHOC'

const isImageKey = fileName => {
  const ext = (fileName || '').split('.').pop()?.toLowerCase()
  return ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(ext)
}

const FileImagesManager = props => {
  const { prop, formObject, canUpdate, devMode } = props

  const { files, isUploading, refresh, uploadFiles, removeFile, status, processor, fileProcessorId, getFileUrl } =
    useFiles(formObject?.obId, prop.key)
  const [filesToUpload, setFilesToUpload] = useState([])
  const [validationMessages, setValidationMessages] = useState([])
  const [showDownload, setShowDownload] = useState(false)
  const fileInfoRef = useRef(null)
  const [deleteFileInfo, setDeleteFileInfo] = useState(null)
  const [deleteInProgress, setDeleteInProgress] = useState(false)
  const [showVersions, setShowVersions] = useState(false)

  // Thumbnail URL cache
  const [thumbUrls, setThumbUrls] = useState({}) // { fileKey: url }

  // Grid options via prop.imageGrid (defaults applied when absent)
  const gridCols = prop?.imageGrid?.cols ?? prop?.thumbCols ?? 5
  const gridGap = prop?.imageGrid?.gap ?? 10
  const thumbHeight = prop?.imageGrid?.height ?? 128
  const showLabels = prop?.imageGrid?.showLabels ?? true

  useEffect(() => {
    refresh()
  }, [refresh, formObject.obId, formObject?.vid, prop.key])

  // Dropzone accepts only images
  const { getRootProps, getInputProps } = useDropzone({
    accept: { 'image/*': [] },
    onDrop: (acceptedFiles, fileRejections) => {
      if (prop.readonly !== true && canUpdate === true) {
        const imagesOnly = acceptedFiles.filter(f => (f.type && f.type.startsWith('image')) || isImageKey(f.name))
        const ignoredCount = acceptedFiles.length - imagesOnly.length + (fileRejections?.length || 0)
        if (ignoredCount > 0) {
          setValidationMessages([`${ignoredCount} file(s) ignored: only image files are allowed.`])
        } else {
          setValidationMessages([])
        }
        setFilesToUpload(imagesOnly.map(f => Object.assign(f)))
      }
    }
  })

  const hasError = () => false

  const handleUpload = async () => {
    await uploadFiles(filesToUpload)
    setFilesToUpload([])
  }
  const handleRemoveFile = file => setFilesToUpload(prev => prev.filter(i => i.name !== file.name))
  const handleRemoveAllFiles = () => setFilesToUpload([])

  const handleDeleteFileClick = file => setDeleteFileInfo(file)
  const cancelDeleteFile = () => setDeleteFileInfo(null)

  const handleDeleteFile = async () => {
    setDeleteInProgress(true)
    await removeFile(deleteFileInfo.fileKey)
    await refresh()
    setDeleteInProgress(false)
    setDeleteFileInfo(null)
  }

  // Build a unique list (latest versions unless showVersions)
  const groupAndSortFiles = useCallback(
    array => {
      try {
        const grouped = array.reduce((acc, item) => {
          if (!acc[item.fileName]) acc[item.fileName] = []
          acc[item.fileName].push({ ...item })
          return acc
        }, {})
        Object.keys(grouped).forEach(key => {
          grouped[key].sort((a, b) => b.fileVersion - a.fileVersion)
          if (showVersions) {
            for (let i = 1; i < grouped[key].length; i++) grouped[key][i]['old'] = true
          }
        })
        return showVersions ? Object.values(grouped).flat() : Object.values(grouped).map(arr => arr[0])
      } catch (e) {
        console.error('Error with groupAndSortFiles', e)
        return array
      }
    },
    [showVersions]
  )

  const completeList = useMemo(() => {
    const imagesOnly = (files || []).filter(
      it => isImageKey(it.fileName) || (it.fileContentType || '').startsWith('image')
    )
    return groupAndSortFiles(imagesOnly)
  }, [files, groupAndSortFiles])

  // Fetch signed URLs for visible files
  useEffect(() => {
    let cancelled = false

    const run = async () => {
      const entries = await Promise.all(
        (completeList || []).map(async f => {
          try {
            const url = await getFileUrl(f.fileKey)
            return [f.fileKey, url]
          } catch (e) {
            return [f.fileKey, null]
          }
        })
      )
      if (!cancelled) {
        const map = {}
        entries.forEach(([k, v]) => (map[k] = v))
        setThumbUrls(map)
      }
    }
    if (completeList?.length) run()
    return () => {
      cancelled = true
    }
  }, [completeList, getFileUrl])

  const fileListToUpload = filesToUpload.map(file => (
    <ListItem key={`toupload-${file.name}`}>
      <Grid container spacing={2}>
        <Grid item xs={1}>
          <Icon icon={'mdi:image-outline'} />
        </Grid>
        <Grid item xs={8}>
          <Typography className='file-name'>{file.name} …</Typography>
        </Grid>
        <Grid item>
          <Typography className='file-size'>({Math.round((file.size || 0) / 1024)} kb)</Typography>
        </Grid>
      </Grid>
      <IconButton onClick={() => handleRemoveFile(file)}>
        <Icon icon='tabler:x' fontSize={20} />
      </IconButton>
    </ListItem>
  ))

  const getLocalTime = value => {
    const ts = parseInt(value)
    return new Date(ts).toLocaleString(undefined, {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const fileControlHeader = () => {
    const conditionalRootProps = canUpdate
      ? getRootProps({ className: 'dropzone', style: { backgroundColor: '#F0F0F0', padding: '6px' } })
      : { className: 'dropzone', style: { backgroundColor: '#F0F0F0', padding: '6px' } }
    return (
      <Box {...conditionalRootProps}>
        {canUpdate === true ? <input {...getInputProps()} /> : null}
        <Box sx={{ display: 'flex', flexDirection: 'column', backgroundColor: '#F0F0F0' }}>
          <Box sx={{ mb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Grid container spacing={2}>
              {uploadAreaFileTitle()}
              {prop.readonly !== true ? (
                <>{isUploading ? uploadInProgressArea() : showVersionsSwitch()}</>
              ) : (
                <>{showVersionsSwitch()}</>
              )}
            </Grid>
          </Box>
        </Box>
        <FileValidationErrors errorList={validationMessages} />
      </Box>
    )
  }

  const uploadAreaFileTitle = () => {
    const labelNode = props.label || prop.label
    return (
      <Grid item xs={8}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Icon icon='mdi:image-multiple-outline' fontSize='1.75rem' />
          <Box sx={{ ml: 1, mb: 1 }}>{labelNode}</Box>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography variant={'caption'} sx={{ marginTop: '-6px', marginLeft: '36px' }}>
            {canUpdate === true ? 'Drag here or click to upload images.' : 'Read only'}
          </Typography>
        </Box>
      </Grid>
    )
  }

  const showVersionsSwitch = () => {
    return files?.length ? (
      <Grid item xs={4}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', height: '32px' }}>
          <FormControlLabel
            control={
              <Switch
                onClick={event => event.stopPropagation()}
                checked={showVersions}
                onChange={() => setShowVersions(!showVersions)}
              />
            }
            label='Show Versions'
          />
        </div>
      </Grid>
    ) : null
  }

  const uploadInProgressArea = () => (
    <Grid item xs={2}>
      <Icon icon='line-md:cloud-upload-loop' fontSize='1.75rem' />
    </Grid>
  )

  const ImagesGrid = () => {
    if (!completeList?.length) return null
    return (
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))`,
          gap: `${gridGap}px`,
          mt: 1
        }}
      >
        {completeList.map((file, idx) => {
          const url = thumbUrls[file.fileKey]
          const isOld = file?.old === true
          return (
            <Box
              key={`img-${file.fileKey}-${idx}`}
              sx={{
                position: 'relative',
                borderRadius: 1,
                overflow: 'hidden',
                outline: isOld ? '2px dashed rgba(0,0,0,0.25)' : '1px solid rgba(0,0,0,0.1)',
                cursor: 'pointer'
              }}
              onClick={() => {
                fileInfoRef.current = file
                setShowDownload(true)
              }}
            >
              {/* image */}
              <Box
                component='img'
                src={url || ''}
                alt={file.fileName}
                sx={{ width: '100%', height: `${thumbHeight}px`, objectFit: 'cover', display: 'block' }}
                onError={e => {
                  e.currentTarget.style.display = 'none'
                }}
              />

              {/* Top-right delete button when editable */}
              {canUpdate === true ? (
                <Box sx={{ position: 'absolute', top: 4, right: 4, display: 'flex', gap: 0.5 }}>
                  <Tooltip title='Delete'>
                    <IconButton
                      size='small'
                      onClick={event => {
                        event.stopPropagation()
                        handleDeleteFileClick(file)
                      }}
                      sx={{ bgcolor: 'rgba(255,255,255,0.85)' }}
                    >
                      <Icon icon='ph:trash-bold' fontSize={15} />
                    </IconButton>
                  </Tooltip>
                </Box>
              ) : null}

              {/* Label / meta */}
              {showLabels ? (
                <Box sx={{ p: 0.5, fontSize: 12, color: 'text.secondary' }}>
                  <Typography variant='caption' sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {file.fileName} (v{file.fileVersion})
                  </Typography>
                  <Typography variant='caption'>{getLocalTime(file.fileLastMod)}</Typography>
                </Box>
              ) : null}
            </Box>
          )
        })}
      </Box>
    )
  }

  return (
    <Box position={'relative'}>
      {showDownload === true ? (
        <FileManagerDownloadDialog {...props} fileInfo={fileInfoRef} show={showDownload} setShow={setShowDownload} />
      ) : null}
      {fileControlHeader()}

      {filesToUpload.length ? (
        <Fragment>
          <List dense>{fileListToUpload}</List>
          <Box className='buttons' sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
            <Button color='error' variant='outlined' onClick={handleRemoveAllFiles} sx={{ marginRight: '10px' }}>
              Remove all and cancel
            </Button>
            <Button variant='contained' onClick={handleUpload}>
              Upload Images
            </Button>
          </Box>
        </Fragment>
      ) : null}

      {processor?.processingList?.length ? (
        <Fragment>
          <List dense>
            <FileListProcessing processor={processor} renderFilePreview={() => null} />
          </List>
        </Fragment>
      ) : null}
      {status?.completeWaiting === true ? (
        <Grid container>
          <Grid item xs={12} sx={{ mb: 4 }}>
            <Alert variant='outlined' severity='success'>
              Image uploaded attaching...
            </Alert>
          </Grid>
        </Grid>
      ) : null}

      {/* Delete confirm inline banner (optional minimal) */}
      {deleteFileInfo ? (
        <Box sx={{ my: 1, display: 'flex', gap: 1, alignItems: 'center' }}>
          <Typography variant='body2'>Delete {deleteFileInfo.fileName}?</Typography>
          <Button size='small' onClick={cancelDeleteFile} disabled={deleteInProgress}>
            Cancel
          </Button>
          <Button size='small' color='error' variant='contained' onClick={handleDeleteFile} disabled={deleteInProgress}>
            Delete
          </Button>
        </Box>
      ) : null}

      <ImagesGrid />
    </Box>
  )
}

export default inputBase(FileImagesManager)

// Allow clicking thumbnails in read-only mode (open/download) while preventing uploads/deletes
FileImagesManager.allowClicksWhenReadonly = true
