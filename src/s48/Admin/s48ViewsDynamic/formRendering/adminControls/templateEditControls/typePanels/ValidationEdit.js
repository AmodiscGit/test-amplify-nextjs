// ValidationEditor.jsx

import React, { useState, useEffect } from 'react'
import PropTypes from 'prop-types'

// Material-UI Components
import TabContext from '@mui/lab/TabContext'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import Tab from '@mui/material/Tab'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { styled } from '@mui/material/styles' // Import styled

// Custom Components
import RawJSONEditor from './RawJSONEdit' // Ensure the path is correct

// Styled Tab Component
const StyledTab = styled(Tab)(({ theme }) => ({
  textTransform: 'none',
  minWidth: 120,
  fontWeight: theme.typography.fontWeightRegular,
  marginBottom: theme.spacing(1),
  backgroundColor: theme.palette.grey[200],
  borderRadius: theme.shape.borderRadius,
  '&.Mui-selected': {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText
  },
  '&:hover': {
    backgroundColor: theme.palette.grey[300]
  },
  boxShadow: '0px 2px 5px rgba(0, 0, 0, 0.1)'
}))

/**
 * ValidationEditor Component
 *
 * Provides a vertical tabbed interface with:
 * - Edit Tab: Placeholder for future GUI-based property editing.
 * - JSON Editor Tab: Contains the RawJSONEditor for direct JSON manipulation.
 */
const ValidationEditor = ({ value, tabName }) => {
  console.log('ValidationEditor props', value)

  // State to manage the current active tab
  const [currentTab, setCurrentTab] = useState('form')

  // State to hold the validation object
  const [editObject, setEditObject] = useState({})

  /**
   * Initialize component state based on props.value
   */
  useEffect(() => {
    if (value && value.validation && typeof value.validation === 'object') {
      setEditObject(value.validation)
    } else {
      setEditObject({})
    }
  }, [value])

  /**
   * Handler for tab changes
   * @param {object} event - The event source of the callback.
   * @param {string} newValue - The new value of the tab.
   */
  const handleTabChange = (event, newValue) => {
    setCurrentTab(newValue)
  }

  return (
    <Box sx={{ flexGrow: 1, bgcolor: 'background.paper', display: 'flex', height: '100%' }}>
      <TabContext value={currentTab}>
        {/* TabList with Vertical Orientation */}
        <Box sx={{ borderRight: 1, borderColor: 'divider', minWidth: 150, padding: 1 }}>
          <TabList
            orientation='vertical'
            onChange={handleTabChange}
            aria-label='Validation Editor Tabs'
            // Adjust spacing between tabs
          >
            <StyledTab label={`Form`} value='form' />
            <StyledTab label='JSON' value='json' />
          </TabList>
        </Box>

        {/* Tab Panels */}
        <Box sx={{ flexGrow: 1, padding: 2 }}>
          {/* Edit Tab Panel */}
          <TabPanel value='form' sx={{ padding: 0 }}>
            {/* 
              TODO: Implement GUI-based editor here.
              You can use form fields, input components, etc., to allow users to edit properties.
            */}
            <Typography variant='body1' color='textSecondary'>
              GUI-based editor will be implemented here.
            </Typography>
          </TabPanel>

          {/* JSON Editor Tab Panel */}
          <TabPanel value='json' sx={{ padding: 0 }}>
            <RawJSONEditor
              value={editObject}
              label=''
              // onApply can be implemented later when handling updates
              onApply={evt => {}}
            />
          </TabPanel>
        </Box>
      </TabContext>
    </Box>
  )
}

ValidationEditor.propTypes = {
  /**
   * The value prop should contain a 'validation' property which is an object.
   */
  value: PropTypes.shape({
    validation: PropTypes.object
  }).isRequired,

  /**
   * Optional tab name for the Edit tab. Defaults to 'Edit' if not provided.
   */
  tabName: PropTypes.string
}

ValidationEditor.defaultProps = {
  tabName: 'Edit'
}

export default ValidationEditor
