// components/PagePropertiesEditor.js
import React from 'react'
import { TextField, Grid, Typography, Box } from '@mui/material'

const PagePropertiesEditor = ({ pageProperties, onSave }) => {
  const [properties, setProperties] = React.useState(pageProperties)

  const handleChange = (event) => {
    const { name, value } = event.target
    setProperties((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  React.useEffect(() => {
    onSave(properties)
  }, [properties, onSave])

  return (
    <Box mb={4}>
      <Typography variant="h6">Page Properties</Typography>
      <Grid container spacing={2}>
        <Grid item xs={6}>
          <TextField
            label="Width"
            name="size[0]"
            value={properties.size[0]}
            onChange={handleChange}
            fullWidth
          />
        </Grid>
        <Grid item xs={6}>
          <TextField
            label="Height"
            name="size[1]"
            value={properties.size[1]}
            onChange={handleChange}
            fullWidth
          />
        </Grid>
        {/* Add more fields as necessary */}
      </Grid>
    </Box>
  )
}

export default PagePropertiesEditor
