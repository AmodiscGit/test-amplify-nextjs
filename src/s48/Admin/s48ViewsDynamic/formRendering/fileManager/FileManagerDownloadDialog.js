// ** React Imports
import { useEffect, useState, forwardRef } from 'react'
import { useFiles } from 'src/s48/Hooks/useFiles'

// ** MUI Imports
import { styled } from '@mui/material/styles'
import { useTheme } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Fade from '@mui/material/Fade'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Link from '@mui/material/Link'
import Select from '@mui/material/Select'
import InputLabel from '@mui/material/InputLabel'
import FormControl from '@mui/material/FormControl'

// ** Styles Import
import 'react-credit-cards/es/styles-compiled.css'

// ** Icon Imports
import Icon from 'src/@core/components/icon'
import useBgColor from 'src/@core/hooks/useBgColor'
import { useSettings } from 'src/@core/hooks/useSettings'

const Transition = forwardRef(function Transition(props, ref) {
  return <Fade ref={ref} {...props} />
})

const FileManagerDownloadDialog = props => {
  const { store, show, setShow, fileInfo } = props
  const obId = props?.formObject?.obId
  const fileGroup = props?.prop?.key
  const { getFileUrl } = useFiles(obId, fileGroup)
  // ** States
  const theme = useTheme()
  const { direction } = theme
  const [downloadType, setDownloadType] = useState('NONE')
  const [url, setUrl] = useState('')
  const popperPlacement = direction === 'ltr' ? 'bottom-start' : 'bottom-end'

  // ** Hooks
  const bgColors = useBgColor()
  const { settings } = useSettings()

  useEffect(() => {}, [])

  const handleBlur = () => console.log(`handleBlur`)

  const handleSubmit = () => {}

  const handleClose = () => {
    setShow(false)
  }

  const executeDownload = async (fileKey, fileName, fileInfo, expiryTime, download = true) => {
    try {
      const opts = download ? { expiresIn: expiryTime, download: { fileName } } : { expiresIn: expiryTime }
      const signedUrl = await getFileUrl(fileKey, opts)
      if (!signedUrl) return 'ERR'

      if (download) {
        const a = document.createElement('a')
        a.style.display = 'none'
        a.href = signedUrl
        a.download = fileName || 'download'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
      } else {
        window.open(signedUrl, '_blank')
      }
      return 'OK'
    } catch (e) {
      console.error('Failed to open/download file:', e)
      return 'ERR'
    }
  }

  return (
    <Dialog
      fullWidth
      open={show}
      maxWidth='sm'
      scroll='body'
      onClose={handleClose}
      onBackdropClick={handleClose}
      TransitionComponent={Transition}
      PaperProps={{ style: { overflowY: 'visible' } }}
      style={{ zIndex: 140000 }}
    >
      <DialogContent
        sx={{
          position: 'relative',
          pb: theme => `${theme.spacing(8)} !important`,
          px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
          pt: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`],
          overflow: 'visible'
        }}
      >
        <IconButton size='small' onClick={handleClose} sx={{ position: 'absolute', right: '1rem', top: '1rem' }}>
          <Icon icon='tabler:x' />
        </IconButton>
        <Box sx={{ mb: 4, textAlign: 'center' }}>
          <Typography variant='h5' sx={{ mb: 3 }}>
            Download File
          </Typography>
        </Box>
        <Grid container spacing={10}>
          <Grid item xs={12}>
            <Box
              onClick={() => {
                setDownloadType('TAB')
                // Generate a fresh signed URL with a sensible expiry (e.g., 5 minutes)
                executeDownload(fileInfo.current.fileKey, fileInfo.current.fileName, fileInfo.current, 300, false)
                setShow(false)
              }}
              sx={{
                py: 4,
                px: 7.2,
                borderRadius: 1,
                cursor: 'pointer',
                ...(downloadType === 'TAB' ? { ...bgColors.primaryLight } : { backgroundColor: 'action.hover' }),
                border: theme =>
                  `1px solid ${downloadType === 'TAB' ? theme.palette.primary.main : theme.palette.divider}`
              }}
            >
              <Box
                sx={{
                  rowGap: 2,
                  columnGap: 3,
                  display: 'flex',
                  alignItems: 'center',
                  textAlign: ['center', 'start'],
                  flexDirection: ['column', 'row']
                }}
              >
                <Box sx={{ display: 'flex' }}>
                  <Icon icon='pixelarticons:tab' fontSize={35} />
                </Box>
                <div>
                  <Typography
                    variant='h6'
                    sx={{ fontWeight: 600, ...(downloadType === 'TAB' ? { color: 'primary.main' } : {}) }}
                  >
                    OPEN IN BROWSER
                  </Typography>
                  <Typography sx={{ ...(downloadType === 'TAB' ? { color: 'primary.main' } : {}) }}>
                    Opens the file in a browser tab if it is able to.
                  </Typography>
                </div>
              </Box>
            </Box>
          </Grid>
          <Grid item xs={12}>
            <Box
              onClick={() => {
                setDownloadType('DOWN')
                // Generate a fresh signed URL with a sensible expiry (e.g., 5 minutes)
                executeDownload(fileInfo.current.fileKey, fileInfo.current.fileName, fileInfo.current, 300, true)
                setShow(false)
              }}
              sx={{
                py: 4,
                px: 7.2,
                borderRadius: 1,
                cursor: 'pointer',
                ...(downloadType === 'DOWN' ? { ...bgColors.primaryLight } : { backgroundColor: 'action.hover' }),
                border: theme =>
                  `1px solid ${downloadType === 'DOWN' ? theme.palette.primary.main : theme.palette.divider}`
              }}
            >
              <Box
                sx={{
                  rowGap: 2,
                  columnGap: 3,
                  display: 'flex',
                  alignItems: 'center',
                  textAlign: ['center', 'start'],
                  flexDirection: ['column', 'row']
                }}
              >
                <Box sx={{ display: 'flex' }}>
                  <Icon icon='fa:download' fontSize={35} />
                </Box>
                <div>
                  <Typography
                    variant='h6'
                    sx={{
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      ...(downloadType === 'DOWN' ? { color: 'primary.main' } : {})
                    }}
                  >
                    DOWNLOAD FILE
                  </Typography>
                  <Typography sx={{ ...(downloadType === 'DOWN' ? { color: 'primary.main' } : {}) }}>
                    This will download the file.
                  </Typography>
                </div>
              </Box>
            </Box>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions
        sx={{
          justifyContent: 'center',
          px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
          pb: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
        }}
      >
        <Button variant='outlined' color='secondary' onClick={handleClose}>
          Cancel
        </Button>
        {/* <Button variant='contained' sx={{ mr: 1 }} onClick={() => handleContinueClick(fileInfo.current)} disabled={false}>
          Continue to open
        </Button> */}
      </DialogActions>
    </Dialog>
  )
}

export default FileManagerDownloadDialog
