import React from 'react'
import { debounce } from 'lodash'
import { connect } from 'react-redux'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'

import Typography from '@mui/material/Typography'
import inputBase from '../hocs/InputHOC'
import { IconButton } from '@mui/material'
import Icon from 'src/@core/components/icon'

import { gqlGetById } from 'src/s48/Core/s48GQL/query/getById'
import { setProperties } from 'src/s48/Store/slices/objects'
import ObjectLookupAdvancedDialog from './ObjectLookupAdvancedDialog'

// const configExample = {
//   lookup: {
//     //will always save to same key
//     showpop: false,
//     addToIndex: 'silOA' //parentId
//   },
//   lookupAdvanced: {
//     lookups: [
//       {
//         name: 'Offtake orgs',
//         listType: 'nameSpaceLists',
//         listFilter: 'CENTRUS.ORGS.OFFTAKE',
//         key: 'company',
//         transform: {}
//       },
//       {
//         name: 'Supplier orgs',
//         listType: 'nameSpaceLists',
//         listFilter: 'CENTRUS.ORGS.SUPPLIER',
//         key: 'company',
//         transform: {}
//       }
//     ]
//   }
// }

class ObjectLookupAdvancedControl extends React.Component {
  constructor(props) {
    super(props)
    //console.log('========== ObjLookupInputControl render props', props)
    this.selectRef = React.createRef()
    this.state = {
      anchorEl: null,
      selectWidth: null,
      filterText: '' // new state to control the filter
    }

    this.obId = props?.formObject?.obId
  }

  getValue = () => {
    if (!this?.props?.formObject) return 'Loading...'
    return this?.props.formObject?.[`${this?.props?.prop.key}-label`] || ''
  }

  handleClick = event => {}

  handleLinkClick = () => {
    this.props.handleOpenWindowEdit()
  }

  getTransformValue = (item, template) => {
    if (!item || !template) return ''
    if (typeof template === 'string' && !template.includes('${')) return template
    if (typeof template !== 'string') return ''
    // Replace ${key} or ${key ?? default} in template with item[key] value or default
    return template.replace(/\$\{([^}]+)\}/g, (match, expr) => {
      // Support for ${key ?? default}
      const parts = expr.split('??').map(s => s.trim())
      const key = parts[0]
      const defaultValue = parts[1]
      const value = item[key]
      return value != null ? value : defaultValue !== undefined ? defaultValue : ''
    })
  }

  render() {
    const { label, formObject, dispatch, value, prop, isDisabled, hasError, errorStyle, canUpdate, lookupListState } =
      this.props

    const selectItem = async (item, config) => {
      //console.log('ObjectLookupAdvancedControl selectItem item:', { item, config })
      //so we have the object that was looked up...
      const propsArray = [
        { key: config.key, value: item.obId },
        { key: `${config.key}-label`, value: item[config?.lookupKey ?? config?.listDisplayKey ?? config?.key] }
      ]
      if (config?.transform) {
        try {
          for (const [key, template] of Object.entries(config.transform)) {
            //console.log(`transform line: key: ${key}, template: ${template}`)
            const transformResult = {
              key: key,
              value: this.getTransformValue(item, template)
            }
            propsArray.push(transformResult)
          }
        } catch (error) {
          console.error('Error with property transforms', error.message)
        }
      }

      dispatch(setProperties({ obId: this.obId, data: propsArray }))
      //console.log(`propsArray:`, propsArray)
    }

    const handleChange = async evt => {
      try {
      } catch (error) {
        console.error(`Error on handleChange:`, error.message)
      }
    }

    const handleOpenLookupModal = () => {
      try {
        this.props.openModal({
          component: (
            <ObjectLookupAdvancedDialog
              formObject={formObject}
              nameSpace={formObject.nameSpace}
              closeModal={this.props.closeModal}
              prop={prop}
              selectItem={selectItem}
            />
          ),
          width: 95,
          height: 80
        })
      } catch (error) {
        console.error(`ObjectLookupAdvancedControl Error on handleOpenLookupModal:`, error.message)
      }
    }

    if (prop?.readonly === true) {
      return <TextField variant='standard' label={label} value={formObject?.[`${prop.key}|label`] ?? 'Loading...'} />
    }

    return (
      <TextField
        name={prop.key}
        label={label}
        ref={this.selectRef}
        error={hasError() === true}
        variant='standard'
        value={''}
        onClick={this.handleClick}
        onChange={handleChange}
        InputProps={{
          readOnly: true,
          autoComplete: 'off',
          form: {
            autoComplete: 'off'
          },
          startAdornment: (
            <InputAdornment position='start' disablePointerEvents={false}>
              <Typography
                component='span'
                variant='body1'
                sx={{
                  textDecoration: 'underline',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  marginLeft: '5px',
                  maxWidth: 180,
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
                title={this.getValue()}
              >
                {this.getValue()}
              </Typography>
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position='end' disablePointerEvents={false}>
              <IconButton size='small' sx={{ marginRight: '5px' }} onClick={handleOpenLookupModal}>
                <Icon icon={'uim:ellipsis-v'} fontSize={20} />
              </IconButton>
            </InputAdornment>
          )
        }}
      />
    )
  }
}

const mapStateToProps = state => ({
  //lookupListState: lookupLists(state)
})

export default connect(mapStateToProps)(inputBase(ObjectLookupAdvancedControl))
