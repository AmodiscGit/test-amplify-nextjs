import React from 'react'
import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'

export const TemplateEditTabList = props => {
  const { controlType, handleTabChange } = props
  console.log('TemplateEditTabList props', props)

  // Define the visibility mapping for control types
  const visibleTabsByControlType = {
    STR: ['VALIDATION', 'STYLE'],
    NUM: ['VALIDATION', 'STYLE'],
    BOOL: ['VALIDATION', 'STYLE'],
    LOOKUP: ['LOOKUP', 'VALIDATION', 'STYLE', 'TRANSFORM'],
    OBJLOOKUP: ['OBJLOOKUP', 'VALIDATION', 'STYLE', 'TRANSFORM'],
    OBJREF: ['OBJREF', 'STYLE'],
    CALCSIMPLE: ['CALCSIMPLE', 'STYLE'],
    TAB: ['TAB'],
    CHILDLIST: ['CHILDLIST'],
    ACCORDION: ['ACCORDION'],
    JSON: ['JSON']
  }

  // Get the tabs to display for the current controlType
  const visibleTabs = [...(visibleTabsByControlType[controlType] || []), 'JSON']

  // Define all tabs
  const allTabs = [
    { key: 'OBJLOOKUP', label: 'OBJLOOKUP' },
    { key: 'LOOKUP', label: 'LOOKUP' },
    { key: 'OBJREF', label: 'OBJREF' },
    { key: 'CALCSIMPLE', label: 'CALCSIMPLE' },
    { key: 'TRANSFORM', label: 'TRANSFORM' },
    { key: 'VALIDATION', label: 'VALIDATION' },
    { key: 'STYLE', label: 'STYLE' },

    { key: 'TAB', label: 'TAB' },
    { key: 'CHILDLIST', label: 'CHILDLIST' },
    { key: 'ACCORDION', label: 'ACCORDION' },
    { key: 'JSON', label: 'JSON' }
  ]

  return (
    <TabList onChange={handleTabChange} sx={{ marginBottom: '5px' }}>
      {allTabs
        .filter(tab => visibleTabs.includes(tab.key))
        .map(tab => (
          <Tab key={tab.key} label={tab.label} value={tab.key} />
        ))}
    </TabList>
  )
}

export default TemplateEditTabList
