import { useState, useEffect } from 'react'
import Grid from '@mui/material/Grid'
import Box from '@mui/material/Box'
import List from '@mui/material/List'
import Button from '@mui/material/Button'
import ListItem from '@mui/material/ListItem'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

export const FileListProcessing = (props) => {
  const { processor, renderFilePreview } = props
  const [uploadingFiles, setUploadingFiles] = useState([])

  useEffect(() => {
    if (processor?.processingList?.length > 0) {
      setUploadingFiles(processor.processingList);
    } else {
      setUploadingFiles([]);
    }
  }, [processor?.processingList]);

  return (
    uploadingFiles.map((file) => (
      <ListItem key={`processing-${file.name}`}>
        <Grid container spacing={3}>
          <Grid item xs={1}>{renderFilePreview(file)}</Grid>
          <Grid item xs={5}><Typography className='file-name'>{file.name}</Typography></Grid>
          <Grid item xs={1}>||</Grid>
          <Grid item xs={2}>
            <Typography className='file-size'>
              ({file.size && (Math.round(file.size / 100) / 10 > 1000
                ? `${(Math.round(file.size / 100) / 10000).toFixed(1)} mb`
                : `${(Math.round(file.size / 100) / 10).toFixed(1)} kb`)})
            </Typography>
          </Grid>
          <Grid item xs={1}><Icon icon='line-md:upload-loop' fontSize={20} /></Grid>
          {file?.COMPLETE === 'true' ? (
            <Grid item xs={1}><Typography className='file-name'>DONE</Typography></Grid>
          ) : (
            <Grid item xs={1}><Typography className='file-name'>UPLOADING</Typography></Grid>
          )}
        </Grid>
        {/* <IconButton onClick={() => handleRemoveFile(file)}>
            <Icon icon='tabler:x' fontSize={20} />
          </IconButton> */}
      </ListItem>
    )
    ))
}

export default FileListProcessing
