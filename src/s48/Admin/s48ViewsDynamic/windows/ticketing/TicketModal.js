import { useEffect, useState, useRef } from 'react'
import { Button, Stack, Typography, Chip, Box, TextField } from '@mui/material'

import { useObject } from 'src/s48/Admin/s48Hooks/appHooks'
//import TicketModalContent from './TicketModalContent'

const TicketModal = props => {
  console.log('TicketModal props', props)
  const { obId, nodeId, closeModal } = props
  const { createAndSave } = useObject()
  const node = useObject(nodeId)
  const target = useObject(obId)
  //const { createObject } = useObject()
  const [saveEnabled, setSaveEnabled] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [selectedSubCategory, setSelectedSubCategory] = useState(null)
  //const [subCategoryParams, setSubCategoryParams] = useState(null) // Holds the selected subcategory's parameters
  const [isConfirmed, setIsConfirmed] = useState(false) // Tracks whether the selection is confirmed
  const [data, setData] = useState([])

  useEffect(() => {
    if (node && node?.supportsubjects) {
      try {
        let ticketConfig = JSON.parse(node.supportsubjects)
        ticketConfig.push(devSubject)
        setData(ticketConfig)
      } catch (error) {}
    }
  }, [node])

  const devSubject = {
    code: 'SYTEMSUPPORT',
    label: 'Support',
    categoryDescription: 'Issues and requests related to system support',
    perms: {},
    color: 'info',
    subcategories: [
      {
        id: '23423',
        label: 'Feature Query',
        code: 'FEATURE',
        color: 'info',
        urgency: 2,
        sla: 5,
        icon: null,
        description: 'A feature enquirey',
        perms: [],
        instructions: 'Please add as much detail as you can here',
        properties: [],
        tasks: [],
        assignTo: ''
      },
      {
        id: '23we3',
        label: 'Bug',
        code: 'BUG',
        color: 'warning',
        urgency: 2,
        sla: 5,
        icon: null,
        description: 'Report a bug',
        perms: [],
        instructions: 'Please add as much detail as you can here',
        properties: [],
        tasks: [],
        assignTo: ''
      }
    ]
  }

  const handleCategoryClick = category => {
    if (!isConfirmed) {
      setSelectedCategory(category)
      setSelectedSubCategory(null) // Reset subcategory selection
      //setSubCategoryParams(null) // Reset subcategory parameters
    }
  }

  const handleSubCategoryClick = subCategory => {
    if (!isConfirmed) {
      setSelectedSubCategory(subCategory)
      //setSubCategoryParams(subCategory) // Load subcategory parameters into state
    }
  }

  const handleContinueClick = async () => {
    if (selectedCategory && selectedSubCategory) {
      setIsConfirmed(true) // Confirm the selection
    }
  }

  const handleReset = () => {
    setSelectedCategory(null)
    setSelectedSubCategory(null)
    //setSubCategoryParams(null) // Reset subcategory parameters
    setIsConfirmed(false) // Reset the confirmation
    setSaveEnabled(false) // Reset the save button state
  }

  const handleSave = async () => {
    const tkt = await createAndSave({
      parentId: `${obId}`,
      nameSpace: `S48.SYS.TICKET`,
      name: `${obId}-TICKET`,
      siloA: selectedCategory.code,
      siloB: selectedSubCategory.code,
      siloC: nodeId,
      notes: notesRef.current
    })
    console.log(`Saved ticket`, tkt)
    //setTicketObId(tktObId)

    const rawCount = parseInt(target?.s48openticketcount, 10)
    const existingCount = isNaN(rawCount) ? 0 : rawCount
    target.s48openticketcount = existingCount + 1
    await target.save()
    closeModal()
  }

  const notesRef = useRef(null)

  const handleNotesChange = e => {
    const { value } = e.target
    console.log(`handleChange`, value)
    notesRef.current = value
    if (!saveEnabled && value) {
      setSaveEnabled(true)
    } else if (saveEnabled && !value) {
      setSaveEnabled(false)
    }
  }

  return (
    <Box sx={{ p: 2 }}>
      <Stack direction='column' spacing={2}>
        <Typography variant='h6'>Raise Issue Ticket</Typography>
        <Typography variant='caption'>
          Please select the relevant category and subcategory and fill in as much detail as possible.
        </Typography>
      </Stack>
      <Stack direction='row' spacing={4} sx={{ mt: 2 }}>
        {/* Left Column: Categories */}
        <Box sx={{ flex: 1 }}>
          <Typography variant='body1' gutterBottom>
            Categories
          </Typography>
          <Stack spacing={1}>
            {isConfirmed ? (
              // Show only the selected category after confirmation
              <Chip
                label={selectedCategory?.label} // Use selectedCategory.label instead of the entire object
                color={selectedCategory?.color ?? 'primary'}
                onClick={handleReset}
                sx={{ cursor: 'pointer' }}
              />
            ) : (
              // Show the full list of categories before confirmation
              data.map((category, index) => (
                <Chip
                  key={`CATEGORY_${category?.id ?? index}`}
                  label={category.label}
                  onClick={() => handleCategoryClick(category)}
                  color={selectedCategory?.code === category.code ? selectedCategory?.color ?? 'primary' : 'default'}
                  sx={{ cursor: 'pointer' }}
                />
              ))
            )}
          </Stack>
        </Box>
        {/* {selectedCategory ? <Typography>{selectedCategory?.categoryDescription}</Typography> : null} */}

        {/* Right Column: Subcategories */}
        <Box sx={{ flex: 1 }}>
          <Typography variant='body1' gutterBottom>
            {selectedCategory?.categoryDescription} {/* Ensure this is a string */}
          </Typography>
          <Stack spacing={1}>
            {isConfirmed ? (
              // Show only the selected subcategory after confirmation
              <Chip
                label={selectedSubCategory?.label} // Use selectedSubCategory.label instead of the entire object
                color={selectedSubCategory?.color ?? 'primary'}
                onClick={handleReset}
                sx={{ cursor: 'pointer' }}
              />
            ) : (
              // Show the full list of subcategories before confirmation
              selectedCategory &&
              data
                .find(category => category.code === selectedCategory?.code)
                ?.subcategories.map(subCategory => (
                  <Chip
                    key={`SUBCARCHIP_${subCategory.id}`}
                    label={subCategory.label}
                    onClick={() => handleSubCategoryClick(subCategory)}
                    color={selectedSubCategory?.id === subCategory.id ? subCategory?.color ?? 'primary' : 'default'}
                    sx={{ cursor: 'pointer' }}
                  />
                ))
            )}
          </Stack>
        </Box>
      </Stack>
      {selectedSubCategory ? (
        <Box sx={{ mt: 4 }}>
          <Typography variant='body1' sx={{ mt: 1 }}>
            {selectedSubCategory?.description}
          </Typography>
        </Box>
      ) : null}
      {/* OK Button */}
      {!isConfirmed && selectedCategory && selectedSubCategory ? (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
          <Button variant='contained' color='primary' onClick={handleContinueClick}>
            CONTINUE
          </Button>
        </Box>
      ) : null}
      {isConfirmed ? (
        <Typography variant='caption'>{selectedSubCategory?.instructions}</Typography> // Ensure this is a string or valid React node
      ) : null}
      {isConfirmed ? (
        <TextField
          name='notes'
          label='Notes'
          variant='standard'
          onChange={handleNotesChange}
          multiline
          rows={4}
          fullWidth
        /> // Ensure this is a string or valid React node
      ) : null}
      {saveEnabled ? (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
          <Button variant='outlined' onClick={closeModal} sx={{ mr: 2 }}>
            Cancel
          </Button>
          <Button variant='contained' color='primary' onClick={handleSave}>
            Save
          </Button>
        </Box>
      ) : null}
    </Box>
  )
}

export default TicketModal
