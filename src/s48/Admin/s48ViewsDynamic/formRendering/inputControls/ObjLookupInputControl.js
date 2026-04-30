import React from 'react'
import { debounce } from 'lodash'
import { connect } from 'react-redux'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import Typography from '@mui/material/Typography'
import FormControl from '@mui/material/FormControl'
import Select from '@mui/material/Select'
import Popper from '@mui/material/Popper'
import Paper from '@mui/material/Paper'
import MenuItem from '@mui/material/MenuItem'
import { IconButton } from '@mui/material'
import Icon from 'src/@core/components/icon'
//import Typography from '@mui/material/Typography'
import { gqlGetById } from 'src/s48/Core/s48GQL/query/getById'
import { loadLookupList, lookupLists, setProperties } from 'src/s48/Store/slices/objects'
import inputBase from '../hocs/InputHOC'

import ObjectLookupInputPopper from './ObjectLookupInputPopper'
import { parseTemplate } from 'src/s48/Utilities/templateStringParser'
import { evaluateExpression } from 'src/s48/Utilities/calcUtils'

const DEFAULT_MENU_ZINDEX = 2000000 // Adjust as needed

class ObjLookupInputControl extends React.Component {
  constructor(props) {
    super(props)
    //console.log('========== ObjLookupInputControl render props', props)
    this.selectRef = React.createRef()
    this.popperRef = React.createRef() // Initialize popperRef
    this.state = {
      anchorEl: null,
      selectWidth: null,
      filterText: '' // new state to control the filter
    }

    this.obId = props?.formObject?.obId
    // this.debouncedDispatch = debounce(() => {
    //   const { prop, lookupListState, dispatch } = this.props
    //   if (!lookupListState[prop?.lookup?.nameSpace] && prop?.lookup?.nameSpace) {
    //     const optionTemplate = {
    //       value: 'obId',
    //       label: prop?.lookup?.optionLabel ?? 'objName'
    //     }
    //     // Dispatch your action here
    //     dispatch(loadLookupList({ data: prop, optionTemplate }))
    //   }
    // }, 1000)
  }

  componentDidMount() {
    //this.debouncedDispatch()
    document.addEventListener('mousedown', this.handleClickOutside)
  }

  componentWillUnmount() {
    document.removeEventListener('mousedown', this.handleClickOutside)
  }

  getValue = () => {
    if (!this?.props?.formObject) return 'Loading...'
    return this?.props.formObject?.[`${this?.props?.prop.key}-label`] || ''
  }

  handleClick = event => {
    if (this.selectRef.current) {
      const { width } = this.selectRef.current.getBoundingClientRect()
      this.setState({ anchorEl: event.currentTarget, selectWidth: width, filterText: '' })
    }
  }

  handleClose = () => {
    //console.log('Closing Popper...')
    this.setState({ anchorEl: null, filterText: '' })
  }

  handleLinkClick = () => {
    //console.log('ObjReferenceControl handleLinkClick', this.props)

    this.props.handleOpenWindowEdit()
    this.setState({ anchorEl: null, filterText: '' })
  }

  handleClickOutside = event => {
    //console.log('ObjLookupInputControl handleClickOutside', event.target)
    try {
      const isOutsideSelect = this.selectRef.current && !this.selectRef.current.contains(event.target)
      const isOutsidePopper = this.popperRef.current && !this.popperRef.current.contains(event.target) // Fix popperRef

      //console.log('Is outside select:', isOutsideSelect)
      //console.log('Is outside popper:', isOutsidePopper)

      if (isOutsideSelect && isOutsidePopper) {
        this.handleClose()
      }
    } catch (error) {
      console.error('Error in handleClickOutside:', error.message)
    }
  }

  handleFilterChange = event => {
    this.setState({ filterText: event.target.value })
  }

  render() {
    const { label, formObject, dispatch, value, prop, isDisabled, hasError, errorStyle, canUpdate } = this.props

    const handleChange = async evt => {
      try {
        console.log('>>>>> ObjLookupInputControl handleChange', {
          value: evt.target.value,
          label: evt.target.label,
          obj: evt.target.selectedObj
        })

        const selectValue = evt.target?.value
        const label = evt.target?.label
        const selectedObj = evt.target?.selectedObj

        if (!prop?.readonly) {
          const evtValue = selectValue
          if (selectValue === 'CLEAR') {
            // Clear the value
            dispatch(
              setProperties({
                obId: this.obId, //to set the properties of the form object
                data: [
                  { key: prop.key, value: '' },
                  { key: `${prop.key}-label`, value: '' }
                ]
              })
            )
            this.handleClose()
            return
          }

          //const item = lookupListState[prop?.lookup?.nameSpace].find(entry => evtValue === entry.value)
          //const evtLabel = item ? item.label : undefined
          const propsArray = [
            {
              key: prop.key,
              value: selectValue,
              prop: { ...prop, __transformContext: { selected: selectedObj, option: selectedObj, label } }
            },
            { key: `${prop.key}-label`, value: label }
          ]

          if (prop.transform) {
            for (const [key, refKey] of Object.entries(prop.transform)) {
              let tVal = refKey
              if (typeof refKey === 'string') {
                let tpl = refKey
                if (!tpl.includes('${') && /\{[^}]+\}/.test(tpl)) {
                  tpl = tpl.replace(/\{([^}]+)\}/g, '${$1}')
                }
                try {
                  tVal = parseTemplate(tpl, {
                    data: selectedObj,
                    selected: selectedObj,
                    option: selectedObj,
                    label,
                    ...selectedObj
                  })
                } catch {}
              }
              propsArray.push({ key, value: tVal })
            }
          }

          dispatch(setProperties({ obId: this.obId, data: propsArray }))
          this.handleClose()
        }
      } catch (error) {
        console.error(`Error on handleChange:`, error.message)
      }
    }

    const { anchorEl, selectWidth, filterText } = this.state
    const open = Boolean(anchorEl)

    // Filter the lookup list based on the filterText.
    //const options = lookupListState[prop?.lookup?.nameSpace] || []
    //const filteredOptions = options.filter(option => option.label.toLowerCase().includes(filterText.toLowerCase()))

    if (prop?.readonly === true) {
      return <TextField variant='standard' label={label} value={formObject?.[`${prop.key}-label`] ?? 'Loading...'} />
    }

    return (
      <FormControl fullWidth>
        {/* <InputLabel id={`selectlbl${prop.key}`} sx={{ marginLeft: '-10px', marginTop: '8px' }}>
          {label ?? prop.key}
        </InputLabel> */}
        <TextField
          labelId={`selectlbl${prop.key}`}
          name={prop.key}
          label={label}
          ref={this.selectRef}
          error={hasError() === true}
          variant='standard'
          value={''}
          onClick={this.handleClick}
          onChange={handleChange}
          open={open}
          InputProps={{
            autoComplete: 'off',
            form: {
              autoComplete: 'off'
            },

            startAdornment: (
              <>
                {/* {this.props?.prop?.lookup?.allowEdit === true ? (
                  <InputAdornment position='start'>
                    <Box sx={{ marginRight: '5px', marginTop: '0px' }}>
                      <IconButton
                        size='small'
                        disabled={this.isReadOnly()}
                        onMouseEnter={() => this.setState({ showEditableLabel: true })}
                        onMouseLeave={() => this.setState({ showEditableLabel: false })}
                      >
                        <Icon icon={'solar:text-field-bold'} fontSize={20} />
                      </IconButton>
                    </Box>
                  </InputAdornment>
                ) : null} */}

                <InputAdornment position='start' disablePointerEvents={false}>
                  <Typography
                    component='span'
                    variant='body1'
                    sx={{
                      textDecoration: 'underline',
                      whiteSpace: 'nowrap',
                      cursor: 'pointer',
                      marginLeft: '5px',
                      maxWidth: '100%',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: 'inline-block',
                      verticalAlign: 'middle'
                    }}
                    onClick={event => {
                      event.stopPropagation()
                      this.handleLinkClick()
                    }}
                    onMouseEnter={() => this.setState({ showOpenLabel: true })}
                    onMouseLeave={() => this.setState({ showOpenLabel: false })}
                  >
                    {this.getValue()}
                  </Typography>
                </InputAdornment>
              </>
            ),
            endAdornment: (
              <InputAdornment position='end' disablePointerEvents={false}>
                <IconButton size='small' sx={{ marginRight: '5px' }}>
                  <Icon icon={'uim:ellipsis-v'} fontSize={20} />
                </IconButton>
              </InputAdornment>
            )
          }}
        >
          {/* {value ? (
            <MenuItem key={'CLEARMENU'} value={'CLEAR'}>
              CLEAR
            </MenuItem>
          ) : null}
          {lookupListState[prop?.lookup?.nameSpace]?.map((option, index) => (
            <MenuItem key={index} value={option.value}>
              {option.label}
            </MenuItem>
          )) || null} */}
        </TextField>

        <ObjectLookupInputPopper
          prop={prop}
          formObject={formObject}
          nameSpace={prop?.lookup?.nameSpace}
          popperRef={this.popperRef} // Ensure popperRef is passed
          open={Boolean(anchorEl)} // Ensure open is derived from anchorEl
          anchorEl={anchorEl} // Pass anchorEl to ObjectLookupInputPopper
          optionValueKey={prop?.lookup?.optionValueKey ?? 'obId'}
          optionLabelKey={prop?.lookup?.optionLabelKey ?? prop?.lookup?.optionLabel}
          handleChange={handleChange}
          handleClickOutside={this.handleClickOutside}
          filterKey={'parentId'}
          filterValue={formObject?.obId}
          selectWidth={selectWidth}
        />
      </FormControl>
    )
  }
}

// Map state to props
const mapStateToProps = state => ({
  //lookupListState: lookupLists(state)
})

export default connect(mapStateToProps)(inputBase(ObjLookupInputControl))
