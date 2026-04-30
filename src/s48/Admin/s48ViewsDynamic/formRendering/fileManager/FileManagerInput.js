// ** React Imports
import { Fragment, useState, useEffect, useRef } from 'react'

// ** MUI Imports
import Grid from '@mui/material/Grid'
import Box from '@mui/material/Box'
import List from '@mui/material/List'
import Button from '@mui/material/Button'
import ListItem from '@mui/material/ListItem'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Switch from '@mui/material/Switch'
import FormGroup from '@mui/material/FormGroup'
import FormControlLabel from '@mui/material/FormControlLabel'

// const useStyles = makeStyles({
//   listItemHover: {
//     cursor: 'pointer',
//     '&:hover': {
//       backgroundColor: '#f2f2f2',
//     },
//   },
// });

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Third Party Imports
import { useDropzone } from 'react-dropzone'

// ** Hooks
import { useFiles } from 'src/s48/Hooks/useFiles'

import FileListProcessing from './FileProcessingList'
import FileManagerDownloadDialog from './FileManagerDownloadDialog'
import FileValidationErrors from './FileValidationErrors'
// Drag/drop + dev UX for inputs
import inputBase from '../hocs/InputHOC'

const getIconNameForFileExtension = fileName => {
  const ext = fileName.split('.').pop().toLowerCase()

  switch (ext) {
    case 'pdf':
      return 'dashicons:pdf'
    case 'doc':
    case 'docx':
      return 'teenyicons:ms-word-solid'
    case 'xls':
    case 'xlsx':
      return 'teenyicons:ms-excel-solid'
    case 'ppt':
    case 'pptx':
      return 'teenyicons:ms-powerpoint-solid'
    case 'jpg':
    case 'jpeg':
      return 'teenyicons:jpg-solid'
    case 'png':
      return 'teenyicons:png-solid'
    case 'gif':
      return 'teenyicons:gif-solid'
    case 'txt':
      return 'teenyicons:text-document-solid'
    case 'zip':
      return 'teenyicons:zip-solid'
    case 'rar':
      return 'simple-icons:rarible'
    default:
      return 'teenyicons:file-solid'
  }
}

export const FileManager = props => {
  // include store and storeGlobal to pass through to InputEditButton for devMode editing UX
  const { prop, formObject, canUpdate, devMode, ability, store, storeGlobal } = props

  // Disable attaching when record is not yet saved
  const isNewRecord = formObject?.vid === 'NEW'
  const canUpload = canUpdate === true && prop.readonly !== true && !isNewRecord

  const {
    files,
    isUploading,
    status,
    refresh,
    uploadFiles,
    removeFile,
    fileProcessorId,
    getFileUrl,
    // processor is used only for processing list UI
    // expose it from the hook for compatibility with FileListProcessing
    // optional chaining handles absence gracefully
    // eslint-disable-next-line no-unused-vars
    processor
  } = useFiles(formObject?.obId, prop?.key)
  const [showDownload, setShowDownload] = useState(false)
  const [showVersions, setShowVersions] = useState(false)
  const [validationMessages, setValidationMessages] = useState([])
  const [deleteFileInfo, setDeleteFileInfo] = useState(null)
  const [deleteInProgress, setDeleteInProgress] = useState(false)
  const fileInfoRef = useRef(null)
  // Prefer HOC-provided label node (includes drag handle in dev mode) when present
  const labelNode = props.label
  const label = labelNode || prop.label
  const [isHovered, setIsHovered] = useState(false) // used for devMode edit button visibility
  const [showEditDialog, setShowEditDialog] = useState(false)
  // ** State
  const [filesToUpload, setFilesToUpload] = useState([]) //ok to have this here...
  const [filesState, setFilesState] = useState([]) // deprecated: kept if needed for future local state
  const [processing, setProcessing] = useState([]) // deprecated: left for minimal footprint

  // useEffect(() => {
  //   console.log(`>>> FILE MANAGER canUpdate ${prop.key}`, canUpdate)
  //   console.log(`>>> FILE MANAGER prop`, prop)
  // }, [canUpdate, prop])

  useEffect(() => {
    refresh()
    // also refresh when vid changes to ensure latest version list
  }, [refresh, formObject.obId, formObject?.vid, prop.key])

  //[fileStore.fileLists[fileProcessorId], fileProcessorId, dispatch])

  const hasError = () => {
    return false
    //return store?.formValidation?.propMessages?.[prop.key] !== undefined
  }

  // ** Hooks
  const { getRootProps, getInputProps } = useDropzone({
    onDrop: acceptedFiles => {
      //console.log("DROOOPPPPP VALIDATION:", prop?.validation)
      if (canUpload) {
        let validatedFiles = []
        if (prop.validation) {
          validatedFiles = validateFiles(acceptedFiles, prop.validation)
        } else {
          validatedFiles = acceptedFiles
        }
        setFilesToUpload(validatedFiles.map(file => Object.assign(file)))
      } else {
        console.warn(`Cannot upload files to a read only filegroup`)
      }
    }
  })

  const validateFiles = (files, validation) => {
    const errors = []
    const acceptedFiles = []
    files.forEach(file => {
      let valid = true
      if (validation?.filetype && validation?.filetype?.value) {
        const isValid = validateExtension(file, validation.filetype.value)
        if (isValid === false) {
          errors.push(`File ${file.name} cannot be uploaded. ${validation.filetype.message}`)
          valid = false
        }
      }
      if (valid === true && validation?.filesize && validation?.filesize?.maxsize) {
        const isValid = validateFileSize(file, validation.filesize.maxsize)
        if (isValid === false) {
          errors.push(`File ${file.name} cannot be uploaded. ${validation.filesize.message}`)
          valid = false
        }
      }
      if (valid === true) {
        acceptedFiles.push(file)
      } else {
        console.log('File is not valid')
      }
    })
    console.log('Errors', errors)
    setValidationMessages(errors)
    return acceptedFiles
  }

  const validateExtension = (file, extensionList) => {
    const fileExtension = getFileExtension(file.name).toLowerCase()
    return extensionList.includes(`.${fileExtension}`)
  }

  const getFileExtension = fileName => {
    const ext = fileName.slice(((fileName.lastIndexOf('.') - 1) >>> 0) + 2)
    return ext
  }

  const validateFileSize = (file, size) => {
    const kbSize = file.size / 1024
    if (kbSize > size) return false
    return true
  }

  const renderFilePreview = file => {
    console.log('???? renderFilePreview', file)
    if (file.type.startsWith('image')) {
      return <img width={38} height={38} alt={file.name} src={URL.createObjectURL(file)} />
    } else {
      const icon = getIconNameForFileExtension(file.name)
      return <Icon icon={icon ?? 'tabler:file-description'} />
    }
  }

  const handleUpload = async () => {
    await uploadFiles(filesToUpload)
    setFilesToUpload([])
  }

  const handleRemoveFile = file => {
    const uploadedFiles = filesToUpload
    const filtered = uploadedFiles.filter(i => i.name !== file.name)
    setFilesToUpload([...filtered])
  }

  const handleDeleteFileClick = file => {
    setDeleteFileInfo(file)
  }

  const cancelDeleteFile = () => {
    setDeleteFileInfo(null)
  }

  const handleDeleteFile = async () => {
    setDeleteInProgress(true)
    await removeFile(deleteFileInfo.fileKey)
    await refresh()
    setDeleteInProgress(false)
    setDeleteFileInfo(null)
  }

  const fileListToUpload = filesToUpload.map(file => (
    <ListItem key={`toupload-${file.name}`}>
      <Grid container spacing={2}>
        <Grid item xs={1}>
          {renderFilePreview(file)}
        </Grid>
        <Grid item xs={8}>
          <Typography className='file-name'>{file.name} ...</Typography>
        </Grid>

        <Grid item>
          <Typography className='file-size'>
            (
            {file.size &&
              (Math.round(file.size / 100) / 10 > 1000
                ? `${(Math.round(file.size / 100) / 10000).toFixed(1)} mb`
                : `${(Math.round(file.size / 100) / 10).toFixed(1)} kb`)}
            )
          </Typography>
        </Grid>
      </Grid>
      <IconButton onClick={() => handleRemoveFile(file)}>
        <Icon icon='tabler:x' fontSize={20} />
      </IconButton>
    </ListItem>
  ))

  //uiw:file-pdf
  //vscode-icons:file-type-word
  //vscode-icons:file-type-excel
  //iconoir:jpeg-format
  //ph:file-text-bold
  //icon-park:file-zip
  //teenyicons:gif-outline

  const FileListComplete = props => {
    //console.log("FileListComplete", props)
    if (props?.completeList) {
      const completeList = groupAndSortFiles(props.completeList)
      //console.log("completeList", completeList)
      if (completeList) {
        return completeList.map((file, index) => (
          <Fragment key={`file-complete-${file.fileKey}-${index}`}>
            {deleteFileInfo?.fileKey !== file.fileKey ? (
              <ListItem
                key={`file-${file.fileKey}-${index}`}
                sx={{
                  cursor: 'pointer',
                  backgroundColor: file?.old ? '#EFEFEF' : 'initial',
                  '&:hover': {
                    backgroundColor: 'rgba(0, 0, 0, 0.04)' // Change as desired
                  }
                }}
                onClick={() => {
                  //console.log("File download click")
                  fileInfoRef.current = file
                  setShowDownload(true)
                }}
              >
                <Tooltip title={`v${file?.fileVersion} uploaded by: ${file?.uploadedBy}`}>
                  <Grid container spacing={2}>
                    <Grid item xs={7}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        {file?.old !== true ? (
                          <Icon icon={getIconNameForFileExtension(file.fileName)} style={{ marginTop: '2px' }} />
                        ) : (
                          <Icon icon={'iconamoon:history-fill'} style={{ marginTop: '2px' }} />
                        )}

                        <Typography className='file-name' style={{ marginLeft: '8px', marginTop: '4px' }}>
                          {file.fileName}
                        </Typography>
                        <Typography style={{ marginLeft: '8px', marginTop: '4px' }} variant='body2'>
                          (v{file?.fileVersion ?? '...'})
                        </Typography>
                      </div>
                    </Grid>
                    {/* <Grid item >|| {file.key}</Grid> */}
                    <Grid item xs={2}>
                      <Typography className='file-size' variant='body2' sx={{ marginTop: '8px' }}>
                        {file.displaySize}
                      </Typography>
                    </Grid>

                    <Grid item xs={2}>
                      <Typography className='file-size' variant='body2' sx={{ marginTop: '8px' }}>
                        {getLocalTime(file.fileLastMod)}{' '}
                      </Typography>
                    </Grid>
                    {canUpload === true ? (
                      <Grid item xs={1} style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <IconButton
                          onClick={event => {
                            event.stopPropagation() // Stop event from bubbling up
                            handleDeleteFileClick(file)
                          }}
                        >
                          <Icon icon='ph:trash-bold' fontSize={15} />
                        </IconButton>
                      </Grid>
                    ) : null}
                  </Grid>
                </Tooltip>
              </ListItem>
            ) : (
              <ListItem
                key={`file-${file.fileKey}-${index}`}
                sx={{
                  cursor: 'pointer',
                  padding: '5px',
                  backgroundColor: file?.old ? '#EFEFEF' : 'initial',
                  '&:hover': {
                    backgroundColor: 'rgba(250, 0, 0, 0.4)' // Change as desired
                  }
                }}
              >
                <Tooltip title={`v${file?.fileVersion} uploaded by: ${file?.uploadedBy}`}>
                  <Grid container spacing={0}>
                    <Grid item xs={8}>
                      <div style={{ display: 'flex', alignItems: 'center', marginLeft: '12px', marginTop: '4px' }}>
                        {file?.old !== true ? (
                          <Icon icon={getIconNameForFileExtension(file.fileName)} />
                        ) : (
                          <Icon icon={'iconamoon:history-fill'} sx={{ marginLeft: '10px' }} />
                        )}
                        <Typography className='file-name' style={{ marginLeft: '8px', marginTop: '3px' }}>
                          {file.fileName}
                        </Typography>
                        <Typography style={{ marginLeft: '8px', marginTop: '3px' }} variant='body2'>
                          (v{file?.fileVersion ?? '...'})
                        </Typography>
                      </div>
                    </Grid>
                    <Grid item xs={4}>
                      {deleteInProgress !== true ? (
                        <Grid container justifyContent='flex-end' spacing={0}>
                          <Grid item>
                            <Button variant='outline' size='small' color='primary' onClick={cancelDeleteFile}>
                              Cancel
                            </Button>
                          </Grid>
                          <Grid item>
                            <Button variant='contained' size='small' color='secondary' onClick={handleDeleteFile}>
                              Delete
                            </Button>
                          </Grid>
                        </Grid>
                      ) : (
                        <Grid container justifyContent='flex-end' spacing={0}>
                          <Grid item>
                            <Typography style={{ marginRight: '5px', marginTop: '3px' }}>Deleting...</Typography>
                          </Grid>
                        </Grid>
                      )}
                    </Grid>
                  </Grid>
                </Tooltip>
              </ListItem>
            )}
          </Fragment>
        ))
      } else return null
    } else return null
  }

  const groupAndSortFiles = array => {
    //`groupAndSortFiles`, array)
    try {
      const grouped = array.reduce((acc, item) => {
        if (!acc[item.fileName]) {
          acc[item.fileName] = []
        }
        acc[item.fileName].push({ ...item }) // Cloning the object
        return acc
      }, {})

      Object.keys(grouped).forEach(key => {
        grouped[key].sort((a, b) => b.fileVersion - a.fileVersion)
        if (showVersions) {
          for (let i = 1; i < grouped[key].length; i++) {
            grouped[key][i]['old'] = true
          }
        }
      })

      if (showVersions) {
        return Object.values(grouped).flat()
      } else {
        return Object.values(grouped).map(arr => arr[0])
      }
    } catch (error) {
      console.error('Error with groupAndSortFiles', error.message)
    }
  }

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

  const handleRemoveAllFiles = () => {
    setFilesToUpload([])
  }

  const fileControlHeader = () => {
    const conditionalRootProps = canUpload
      ? getRootProps({
          className: 'dropzone',
          style: { backgroundColor: hasError() ? '#FF8181' : '#F0F0F0', padding: '6px', marginBottom: '0px' }
        })
      : {
          className: 'dropzone',
          style: { backgroundColor: hasError() ? '#FF8181' : '#F0F0F0', padding: '6px', marginBottom: '0px' }
        }
    return (
      <Box {...conditionalRootProps}>
        {canUpload === true ? <input {...getInputProps()} /> : null}
        <Box
          sx={{
            display: 'flex',
            textAlign: 'left',
            alignItems: 'left',
            flexDirection: 'column',
            backgroundColor: hasError() ? '#FF8181' : '#F0F0F0'
          }}
        >
          <Box
            sx={{
              mb: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <Grid container spacing={2}>
              {uploadAreaFileTitle()}
              {prop.readonly !== true && !isNewRecord ? (
                <>{isUploading !== false ? <> {uploadInProgressArea()}</> : <>{showVersionsSwitch()}</>}</>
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
    return (
      <Grid item xs={8}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {canUpload === true ? (
            <Icon icon='lets-icons:upload' fontSize='1.75rem' />
          ) : (
            <Icon icon='fa:files-o' fontSize='1.75rem' />
          )}
          {/* Render HOC-provided label (with drag handle) when available; fallback to plain text */}
          <Box sx={{ ml: 1, mb: 1 }}>
            {labelNode ? labelNode : <Typography sx={{ mb: 0, mt: 0 }}>{prop.label}</Typography>}
          </Box>
        </Box>
        {hasError() ? (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography variant={'caption'} sx={{ marginTop: '-15px', marginLeft: '36px' }}>
              {/* {store?.formValidation?.propMessages?.[prop.key]} */}
              VALIDATION MESSAGE GOES HERE
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography variant={'caption'} sx={{ marginTop: '-6px', marginLeft: '36px' }}>
              {canUpload
                ? 'Drag here or click to upload files.'
                : isNewRecord
                ? 'You need to save this item before you can attach files'
                : 'Read only'}
            </Typography>
          </Box>
        )}
      </Grid>
    )
  }

  const showVersionsSwitch = () => {
    return (
      <>
        {files && files?.length ? (
          <Grid item xs={4}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                height: '32px',
                marginTop: '0px'
              }}
            >
              <FormControlLabel
                control={
                  <Switch
                    onClick={event => {
                      event.stopPropagation()
                    }}
                    checked={showVersions}
                    onChange={() => setShowVersions(!showVersions)}
                  />
                }
                label='Show Versions'
              />
            </div>
          </Grid>
        ) : null}
      </>
    )
  }

  const uploadInProgressArea = () => {
    return (
      <>
        <Grid item xs={2}>
          <Icon icon='line-md:cloud-upload-loop' fontSize='1.75rem' />
        </Grid>
        {/* <Grid item xs={4}>
          <Typography sx={{ mb: 2.5 }}>
            Upload in progress.
          </Typography>
        </Grid> */}
      </>
    )
  }

  return (
    // wrapper enables hover detection
    <Box position={'relative'} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}>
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
              Upload Files
            </Button>
          </Box>
        </Fragment>
      ) : null}
      {processor?.processingList?.length ? (
        <Fragment>
          <List dense>
            <FileListProcessing processor={processor} renderFilePreview={renderFilePreview} />
          </List>
        </Fragment>
      ) : null}
      {status?.completeWaiting === true ? (
        <Grid container>
          <Grid item xs={12} sx={{ mb: 4 }}>
            <Alert variant='outlined' severity='success'>
              File uploaded attaching...
            </Alert>
          </Grid>
        </Grid>
      ) : null}
      <Fragment>
        {files?.length ? (
          <List key={`completeFilesList-${fileProcessorId}`} sx={{ marginTop: '-6px' }}>
            <FileListComplete completeList={files} />
          </List>
        ) : null}
      </Fragment>
    </Box>
  )
}

// Wrap with InputHOC to enable drag handle and left/right drop targets in dev mode
// Allow clicks in read-only mode so users can open/download files while the field itself is non-editable
FileManager.allowClicksWhenReadonly = true

export default inputBase(FileManager)
