// InputHOC.js - Converted to functional component with hooks
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { alpha } from '@mui/material/styles'
import { debounce } from 'lodash'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Popover from '@mui/material/Popover'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'

import Icon from 'src/@core/components/icon'
import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'
import { emitApplicationEvent } from 'src/s48/Store/slices/global'
import { useObject, useWindowManager, useValidation } from 'src/s48/Admin/s48Hooks/appHooks'
//import { openWindow, focusWindow } from 'src/s48/Admin/s48Store/windowmanager'
import { setProperty, setProperties } from 'src/s48/Store/slices/objects'
import PropertyEditorModal from '../../windows/devComponents/PropertyEditorModal'

const inputBase = WrappedComponent => {
  // Create a functional component instead of a class
  const InputBaseHOC = props => {
    const dispatch = useDispatch()

    // Extract props
    const {
      formObject,
      prop,
      isVisible = true,
      isMock = false,
      mockEdit,
      openModal,
      closeModal,
      canUpdate,
      winId
    } = props

    const { openWindow, focusWindow, devMode } = useWindowManager(formObject?.obId)
    const { validateProperty, propValidationState } = useValidation(formObject?.obId, prop.key)

    // Class instance variables become refs or state variables
    const propKey = prop.key
    const obId = formObject?.obId
    const defaultValue = prop?.defaultValue
    const mock = prop?.mock

    // Get initial value
    const getInitialValue = () => {
      let propValue = formObject[propKey]
      if (isMock && mock) {
        if (!formObject[propKey]) {
          propValue = mock?.value
        }
      }
      return propValue ?? ''
    }

    // Replace class state with useState hooks
    const [anchorEl, setAnchorEl] = useState(null)
    const [menuOpen, setMenuOpen] = useState(false)
    const [isHovered, setIsHovered] = useState(false)
    const [showEditDialog, setShowEditDialog] = useState(false)
    const [inputValue, setInputValue] = useState(getInitialValue())
    const [contextMenu, setContextMenu] = useState(null)

    // Refs to replace instance variables
    const enterTimer = useRef(null)
    const lastInputValue = useRef({ key: '', value: '', propMetaData: null })

    // Get validation state from Redux (replaces mapStateToProps)
    const validation = useSelector(state => state.objects.objectValidations[obId])

    // Create debounced update function with useCallback
    const updateProperty = useCallback(() => {
      const { value, propMetaData } = lastInputValue.current
      dispatch(setProperty({ obId, value, prop: propMetaData || prop }))
    }, [dispatch, obId, prop])

    const debouncedUpdate = useMemo(() => debounce(updateProperty, 200), [updateProperty])

    // Handle initial default value effect (componentDidMount equivalent)
    useEffect(() => {
      if (defaultValue && formObject[propKey] === undefined) {
        dispatch(setProperty({ obId, value: defaultValue, prop }))
        setInputValue(defaultValue)
      }
    }, []) // Empty dependency array for componentDidMount behavior

    // Handle prop changes effect (componentDidUpdate equivalent)
    useEffect(() => {
      const newPropValue = formObject[propKey]

      if (defaultValue && newPropValue === undefined) {
        dispatch(setProperty({ obId, value: defaultValue, prop }))
        setInputValue(defaultValue)
      } else if (newPropValue !== inputValue) {
        setInputValue(newPropValue)
      }
    }, [formObject, propKey, defaultValue])

    // Clean up debounced function and timers
    useEffect(() => {
      return () => {
        debouncedUpdate.cancel()
        if (enterTimer.current) {
          clearTimeout(enterTimer.current)
        }
      }
    }, [debouncedUpdate])

    // Convert class methods to functions
    const updateProperties = useCallback(
      values => {
        dispatch(setProperties({ obId, data: values, prop }))
      },
      [dispatch, obId, prop]
    )

    const handleInputChange = useCallback(
      (key, value, propMetaData = null) => {
        lastInputValue.current = { key, value, propMetaData }
        debouncedUpdate()
        setInputValue(value)
      },
      [debouncedUpdate]
    )

    const handleContextMenu = useCallback(
      event => {
        if (!isMock) return
        event.preventDefault()
        setContextMenu(contextMenu === null ? { mouseX: event.clientX, mouseY: event.clientY } : null)
      },
      [isMock, contextMenu]
    )

    const handleCloseContextMenu = useCallback(() => {
      setContextMenu(null)
    }, [])

    const hasError = useCallback(() => {
      if (validation) {
        try {
          if (validation.propMessages[propKey]) return true
          return false
        } catch {}
      }
      return false
    }, [validation, propKey])

    const getErrorMessage = useCallback(() => {
      if (validation) {
        try {
          if (validation?.propMessages) return '*'
          return null
        } catch {
          return null
        }
      }
      return null
    }, [validation])

    const errorStyle = useCallback(() => {
      if (hasError()) return { backgroundColor: '#FDC9C9', paddingLeft: '4px', paddingRight: '4px' }
      else return {}
    }, [hasError])

    const handleMouseEnter = useCallback(
      event => {
        clearTimeout(enterTimer.current)
        enterTimer.current = setTimeout(() => {
          if (!isHovered) {
            setIsHovered(true)
            setAnchorEl(event.currentTarget)
          }
        }, 150)
      },
      [isHovered]
    )

    const handleMouseLeave = useCallback(() => {
      clearTimeout(enterTimer.current)
      setIsHovered(false)
      setAnchorEl(null)
    }, [])

    const handleFocus = useCallback(() => {}, [])

    const handleClick = useCallback(() => {
      focusWindow(obId)
    }, [obId])

    const handleDragStart = useCallback(
      e => {
        e.dataTransfer.setData('text/plain', propKey)
        console.log('drag start:', propKey)
      },
      [propKey]
    )

    const handleDragOver = useCallback(e => {
      e.preventDefault()
    }, [])

    const handleDropLeft = useCallback(
      e => {
        e.preventDefault()
        const droppedKey = e.dataTransfer.getData('text/plain')
        mockEdit({ position: 'before', targetKey: propKey, movingKey: droppedKey })
      },
      [mockEdit, propKey]
    )

    const handleDropRight = useCallback(
      e => {
        e.preventDefault()
        const droppedKey = e.dataTransfer.getData('text/plain')
        mockEdit({ position: 'after', targetKey: propKey, movingKey: droppedKey })
      },
      [mockEdit, propKey]
    )

    const mapStyleToSx = useCallback(
      style => theme => {
        const sx = {}
        if (prop?.readonly === true) {
          sx['pointerEvents'] = 'none'
          sx['cursor'] = 'not-allowed'
          sx.backgroundColor = alpha(theme.palette['primary']['main'], 0.2)
        }

        if (prop.type === 'CALCSIMPLE') {
          sx['pointerEvents'] = 'none'
          sx['cursor'] = 'not-allowed'
          sx.backgroundColor = alpha(theme.palette['primary']['main'], 0.5)
        }

        if (style.backgroundColor) {
          let baseColor = style.backgroundColor
          if (baseColor.includes('.')) {
            const [paletteKey, shade] = baseColor.split('.')
            baseColor = theme.palette[paletteKey][shade]
          }
          sx.backgroundColor = style.backgroundColorOpacity ? alpha(baseColor, style.backgroundColorOpacity) : baseColor
        }
        if (style.color) sx.color = style.color
        if (style.fontWeight) sx.fontWeight = style.fontWeight
        if (style.textAlign) sx.textAlign = style.textAlign
        if (style.fontSize) sx.fontSize = style.fontSize
        if (style.margin) sx.margin = style.margin
        if (style.marginTop) sx.marginTop = style.marginTop
        if (style.marginBottom) sx.marginBottom = style.marginBottom
        if (style.fieldSizing) sx['field-sizing'] = 'content' //for input text areas
        sx.padding = style.padding ?? '4px'

        return sx
      },
      [prop]
    )

    // Action handlers
    const handleOpenWindowEdit = useCallback(() => {
      try {
        if (formObject) {
          const targetObId = formObject[prop?.lookup?.key ?? prop?.lookup?.key ?? propKey]
          if (targetObId) {
            dispatch(openWindow({ obId: targetObId, props: { propkey: propKey, nameSpace: formObject.nameSpace } }))
          }
        }
      } catch (error) {
        console.error(`Error in handleOpenWindowEdit`, error.message)
      }
    }, [dispatch, formObject, prop, propKey])

    const handleOpenModal = useCallback(() => {
      openModal({
        component: (
          <PropertyEditorModal
            formObject={formObject}
            nameSpace={formObject.nameSpace}
            closeModal={closeModal}
            prop={prop}
          />
        ),
        width: 95,
        height: 90
      })
    }, [openModal, closeModal, formObject, prop])

    const handleOpenAddModal = useCallback(() => {
      openModal({
        component: (
          <PropertyEditorModal
            formObject={formObject}
            nameSpace={formObject.nameSpace}
            closeModal={closeModal}
            prop={prop}
            isNewProp={true}
          />
        ),
        width: 95,
        height: 90
      })
    }, [openModal, closeModal, formObject, prop])

    const handleWebSearch = useCallback(() => {
      const searchValue = formObject[propKey]
      if (searchValue) {
        const query = encodeURIComponent(searchValue)
        if (query) {
          window.open(`https://www.google.com/search?q=${query}`, '_blank', 'noopener,noreferrer')
        }
      }
    }, [formObject, propKey])

    const handleOpenWeb = useCallback(() => {
      if (prop.openWeb && prop.openWeb.pattern) {
        let url = prop.openWeb.pattern.replace(/\$\{([^}]+)\}/g, (_, key) => {
          return encodeURIComponent(formObject[key] ?? '')
        })
        if (url && !url.match(/\$\{.+\}/)) {
          window.open(url, '_blank', 'noopener,noreferrer')
        }
      }
    }, [prop, formObject])

    const handleOpenMaps = useCallback(() => {
      if (prop.openMap) {
        let search = formObject[propKey]
        let url = 'https://www.google.com/maps/dir/'
        if (prop?.openMap?.pattern) {
          search = prop.openMap.pattern.replace(/\$\{([^}]+)\}/g, (_, key) => {
            return encodeURIComponent(formObject[key] ?? '')
          })
        }
        url = `${url}${search}`
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    }, [prop, formObject, propKey])

    const editProperty = useCallback(() => {
      if (winId)
        dispatch(
          emitApplicationEvent({
            message: 'Edit property definition',
            target: `TemplateDesigner//${winId}`,
            data: propKey
          })
        )
      handleCloseContextMenu()
    }, [dispatch, winId, propKey, handleCloseContextMenu])

    // Render (converted from class render method)
    const style = prop?.style || {}

    return (
      <div
        draggable={isMock}
        onDragStart={isMock ? handleDragStart : null}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onMouseDown={handleClick}
        onContextMenu={handleContextMenu}
        style={{
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          position: 'relative',
          opacity: devMode && isVisible === false ? 0.5 : 1
        }}
      >
        {isMock && (
          <>
            <div
              style={{
                position: 'absolute',
                left: 0,
                width: 20,
                height: '100%',
                background: 'rgba(0,0,0,0.02)',
                zIndex: 2,
                cursor: 'col-resize'
              }}
              onDragOver={handleDragOver}
              onDrop={handleDropLeft}
            />
            <div
              style={{
                position: 'absolute',
                right: 0,
                width: 20,
                height: '100%',
                background: 'rgba(0,0,0,0.02)',
                zIndex: 2,
                cursor: 'col-resize'
              }}
              onDragOver={handleDragOver}
              onDrop={handleDropRight}
            />
          </>
        )}
        <ErrorBoundary prop={prop}>
          <FormControl error={hasError()} fullWidth sx={mapStyleToSx(style)}>
            <WrappedComponent
              {...props}
              key={`inpt-${propKey}-${formObject.vid}`}
              value={inputValue ?? ''}
              handleOpenWindowEdit={handleOpenWindowEdit}
              validateProperty={validateProperty}
              propValidationState={propValidationState}
              onChange={e => handleInputChange(propKey, e.target.value, {})}
              label={
                <span>
                  {isVisible === false ? (
                    <Icon
                      icon='gridicons:not-visible'
                      fontSize={'15'}
                      style={{ marginRight: '2px', marginTop: '-3px', verticalAlign: 'middle' }}
                    />
                  ) : null}
                  {hasError() ? (
                    <Icon
                      icon='bxs:error'
                      fontSize={'15'}
                      style={{ marginRight: '2px', marginTop: '-3px', verticalAlign: 'middle' }}
                    />
                  ) : (
                    '> '
                  )}
                  {`${prop?.label ?? propKey} `}
                  {canUpdate === false ? (
                    <Tooltip title='Read only'>
                      <Icon
                        icon='material-symbols:lock-outline'
                        fontSize={'15'}
                        style={{ marginTop: '-5px', verticalAlign: 'middle' }}
                      />
                    </Tooltip>
                  ) : null}
                  {prop?.type && prop.type.indexOf('CALC') > -1 ? (
                    <Tooltip title='Calculated field'>
                      <Icon
                        icon='solar:calculator-linear'
                        fontSize={'17'}
                        style={{ marginTop: '-4px', verticalAlign: 'middle' }}
                      />
                    </Tooltip>
                  ) : null}
                  {prop?.type && prop.type.indexOf('OBJ') === 0 ? (
                    <Tooltip title='Object reference field'>
                      <Icon
                        icon='flowbite:link-outline'
                        fontSize={'17'}
                        style={{ marginTop: '-4px', verticalAlign: 'middle' }}
                      />
                    </Tooltip>
                  ) : null}
                  {devMode === true && ` // key: ${propKey}`}
                </span>
              }
              setProperty={handleInputChange}
              onFocus={handleFocus}
              onClick={handleClick}
              hasError={hasError}
              errorStyle={errorStyle()}
            />
          </FormControl>

          {(prop?.infotext || prop?.info) && isHovered ? (
            <Tooltip title={prop?.infotext ?? prop?.info}>
              <IconButton color='primary' size='small' sx={{ mt: 4 }}>
                <Icon icon='clarity:info-solid' />
              </IconButton>
            </Tooltip>
          ) : null}

          {formObject[propKey] && (prop?.webSearch || prop?.websearch) && !prop.openWeb ? (
            <Tooltip title={'Search web'}>
              <IconButton color='primary' size='small' sx={{ mt: 4 }} onClick={handleWebSearch}>
                <Icon icon='lineicons:www-cursor' />
              </IconButton>
            </Tooltip>
          ) : null}

          {formObject[propKey] && prop.openWeb ? (
            <Tooltip title={prop?.openWeb?.toolTip ?? 'Open web page'}>
              <IconButton color='primary' size='small' sx={{ mt: 4 }} onClick={handleOpenWeb}>
                <Icon icon={prop?.openWeb?.icon ?? 'humbleicons:url'} />
              </IconButton>
            </Tooltip>
          ) : null}

          {formObject[propKey] && prop.openMap ? (
            <Tooltip title={'Open map'}>
              <IconButton color='primary' size='small' sx={{ mt: 4 }} onClick={handleOpenMaps}>
                <Icon icon='lets-icons:map' />
              </IconButton>
            </Tooltip>
          ) : null}

          {devMode === true && isHovered && isMock !== true ? (
            <Stack
              direction='column'
              sx={{
                position: 'absolute',
                right: '0px',
                marginTop: '0px',
                backgroundColor: 'rgba(255, 255, 255, 0.86)',
                borderRadius: '6px'
              }}
            >
              <Tooltip title='Open property info'>
                <IconButton color='primary' size='small' onClick={handleOpenModal}>
                  <Icon icon='akar-icons:edit' fontSize='18px' />
                </IconButton>
              </Tooltip>
              <Tooltip title='Create new field'>
                <IconButton color='primary' size='small' sx={{ marginTop: '-6px' }} onClick={handleOpenAddModal}>
                  <Icon icon='akar-icons:plus' fontSize='18px' />
                </IconButton>
              </Tooltip>
            </Stack>
          ) : null}

          {(prop?.type === 'OBJLOOKUP' || prop?.type === 'OBJREF') &&
          prop?.lookup?.showpop !== false &&
          formObject[propKey] &&
          ((prop.lookup.showpop && isHovered) || prop?.lookup?.popPinned === true || prop?.lookup?.pinPop === true) ? (
            <Tooltip title='Show details'>
              <IconButton color='primary' size='small' sx={{ mt: 4 }} onClick={handleOpenWindowEdit}>
                <Icon icon='fluent:open-12-regular' />
              </IconButton>
            </Tooltip>
          ) : null}
        </ErrorBoundary>

        {/* Context Menu */}
        {isMock ? (
          <Menu
            open={contextMenu !== null}
            onClose={handleCloseContextMenu}
            anchorReference='anchorPosition'
            anchorPosition={contextMenu !== null ? { top: contextMenu.mouseY, left: contextMenu.mouseX } : undefined}
            sx={{
              zIndex: theme => 300000
            }}
          >
            <MenuItem onClick={editProperty}>Edit</MenuItem>
            <MenuItem onClick={() => console.log('Delete Action')}>Delete</MenuItem>
            <MenuItem onClick={() => console.log('Duplicate Action')}>Duplicate</MenuItem>
          </Menu>
        ) : null}
      </div>
    )
  }

  // Replace connect HOC with a custom hook wrapper
  const ConnectedInputBaseHOC = props => {
    const { formObject } = props
    const obId = formObject?.obId
    const validation = useSelector(state => state.objects.objectValidations[obId])

    return <InputBaseHOC {...props} validation={validation} />
  }

  return ConnectedInputBaseHOC
}

export default inputBase
