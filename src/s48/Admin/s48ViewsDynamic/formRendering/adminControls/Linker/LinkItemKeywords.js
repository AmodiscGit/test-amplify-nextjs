import { useEffect, useState, useMemo } from 'react'
import { styled } from '@mui/material/styles'
import Chip from '@mui/material/Chip'
import Box from '@mui/material/Box'
import { Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'

const ListItem = styled('li')(({ theme }) => ({
  margin: theme.spacing(0.5)
}))

const LinkItemKeywords = props => {
  const { item, setItem, keywordOptions, mode, selectKeyword, unselectKeyWord } = props
  //console.log(`LinkItemKeywords item`, item)
  // useEffect(() => {
  //   if (item) {
  //     console.log(`LinkItemKeywords item.props`, item.props)
  //   }
  // }, [item])

  // Parse keywords from mutableItem.props array (find keywords entry)
  const selectedKeywords = useMemo(() => {
    if (!item?.props) return []
    const keywordsProp = item.props.find(prop => prop.key === 'keywords')
    if (!keywordsProp?.value) return []
    return keywordsProp.value
      .split(',')
      .map(kw => kw.trim())
      .filter(Boolean)
      .sort() // Sort alphabetically
  }, [item?.props])

  // Filter out selected keywords from available options
  const currentOptions = useMemo(() => {
    if (!keywordOptions) return []
    return keywordOptions.filter(opt => !selectedKeywords.includes(opt))
  }, [keywordOptions, selectedKeywords])

  const updateKeywords = newKeywords => {
    // Update keywords in the props array
    const sortedKeywords = [...newKeywords].sort() // Sort alphabetically
    const keywordString = sortedKeywords.join(', ')
    const updatedProps = [...item.props]

    // Find existing keywords prop or create new one
    const keywordsPropIndex = updatedProps.findIndex(prop => prop.key === 'keywords')

    if (keywordsPropIndex >= 0) {
      // Update existing keywords prop
      updatedProps[keywordsPropIndex] = { ...updatedProps[keywordsPropIndex], value: keywordString }
    } else {
      // Add new keywords prop
      updatedProps.push({ key: 'keywords', value: keywordString })
    }

    const updatedItem = { ...item, props: updatedProps }
    setItem(updatedItem) // Trigger re-render with new object reference
  }

  const addKeyword = keyword => {
    if (selectedKeywords.includes(keyword)) return // Prevent duplicates

    const newKeywords = [...selectedKeywords, keyword]
    updateKeywords(newKeywords)
    selectKeyword?.(keyword)
  }

  const removeKeyword = keyword => {
    const newKeywords = selectedKeywords.filter(kw => kw !== keyword)
    updateKeywords(newKeywords)
    unselectKeyWord?.(keyword)
  }

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        flexWrap: 'wrap',
        listStyle: 'none',
        marginLeft: '20px',
        p: 2
      }}
      component='ul'
    >
      {selectedKeywords.length > 0 && (
        <>
          {selectedKeywords.map(data => (
            <ListItem key={`kws-${data}`} sx={{ mt: 0 }}>
              <Chip
                color='success'
                size='small'
                label={data}
                icon={<Icon icon='mdi:tick' />}
                onClick={() => removeKeyword(data)}
                onDelete={() => removeKeyword(data)}
              />
            </ListItem>
          ))}
        </>
      )}

      <Box sx={{ mt: 2 }}>{keywordOptions?.length ? <Icon icon='dashicons:leftright' /> : null}</Box>

      {currentOptions.length > 0 && (
        <>
          {currentOptions.map(data => (
            <ListItem key={`kw-${data}`} sx={{ mt: 1 }}>
              <Chip
                size='small'
                icon={<Icon icon={keywordOptions?.length ? 'mingcute:left-fill' : ''} />}
                label={data}
                onClick={() => addKeyword(data)}
              />
            </ListItem>
          ))}
        </>
      )}
    </Box>
  )
}

export default LinkItemKeywords
