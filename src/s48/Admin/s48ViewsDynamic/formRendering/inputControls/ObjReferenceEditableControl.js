import React, { useEffect } from 'react'
import TextField from '@mui/material/TextField'
import Box from '@mui/material/Box'
import Icon from 'src/@core/components/icon'
// import MenuItem from '@mui/material/MenuItem'
import { gqlGetById } from 'src/s48/Core/s48GQL/query/getById'
import inputBase from '../hocs/InputHOC'

class ObjReferenceEditableControl extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      lookupObj: null,
      lookupValue: ''
    }
  }

  //   componentDidMount() {
  //     this.fetchObjectById() // Call the async function here
  //   }

  //   async fetchObjectById() {
  //     //console.log('ObjRefControl props', this.props)
  //     if (this?.props?.formObject && this?.props?.prop?.key) {
  //       let objId = null
  //       const lookupType = this.props.prop?.lookup?.type
  //       objId = this.props.formObject[lookupType ?? this.props.prop.key]

  //       //console.log('objId', objId)
  //       try {
  //         const objResult = await gqlGetById(objId) // Call the async function
  //         //console.log('Lookup up obj', objResult)
  //         if (objResult.object) {
  //           this.setState({ lookupObj: objResult.object }) // Update the state with the fetched object
  //           const lookupKey = this.props?.prop?.lookup?.optionLabel ?? this.props?.prop?.lookup?.lookupKey
  //           if (lookupKey) {
  //             // console.log('Display field is:', this.props?.prop?.lookup?.optionLabel)
  //             const value = objResult.object[lookupKey]
  //             //console.log(`Looku up value`, value)
  //             this.setState({ lookupValue: value })
  //           } else {
  //             //console.log('No display field was found')
  //             this.setState({ lookupValue: '' })
  //           }
  //         } else {
  //           this.setState({ lookupObj: null })
  //           this.setState({ lookupValue: '' })
  //         }
  //       } catch (error) {
  //         this.setState({ lookupValue: '' })
  //         console.error('Error fetching object:', error)
  //       }
  //     }
  //   }

  //   componentDidUpdate(prevProps) {
  //     // Handle prop changes
  //     if (prevProps.formObject !== this.props.formObject) {
  //       this.fetchObjectById()
  //       // You can update the state or handle new data here if necessary
  //     }
  //   }

  handleChange = evt => {
    try {
      setProperty(prop.key, evt.target.value, prop)
    } catch (error) {
      console.error('Error handling setting property', error.message)
    }
  }

  render() {
    const {
      label,
      objectRef,
      value,
      prop,
      useRefHookProp,
      winId,
      setProperty,
      isDisabled,
      hasError,
      errorStyle,
      canUpdate,
      sx
    } = this.props

    //console.log('###########>>>> useRefHookProp.current', useRefHookProp.current)

    //const lookupObj = null // useObject(
    //this?.props?.formObject?.[this.props.prop?.lookup?.type ?? this.props.prop?.lookup?.key]
    // )

    const getValue = () => {
      return value
      //   if (!objectRef && value) {
      //     return value
      //   } else if (objectRef) {
      //     console.log('###########>>>> ObjectRef', objectRef.objName)
      //     const lookupValue = objectRef?.[prop?.lookup?.valueKey] ?? ''
      //     console.log('###########>>>> lookupValue', objectRef.objName)
      //     useRefHookProp.current = lookupValue
      //     return value ?? ''
      //   }

      //   if (value && useRefHookProp.current === objectRef?.obId) {
      //     return value
      //   } else {
      //     const lookupValue = objectRef?.[prop?.lookup?.valueKey] ?? null
      //     useRefHookProp.current = objectRef.obId
      //     try {
      //       setProperty(prop.key, lookupValue, prop)
      //     } catch (error) {
      //       console.error('Error handling setting property with the lookup value', error.message)
      //     }
      //   }
    }

    const handleChange = evt => {
      try {
        setProperty(prop.key, evt.target.value, prop)
      } catch (error) {
        console.error('Error handling setting property', error.message)
      }
    }

    return (
      <TextField
        value={getValue()}
        label={label}
        name={prop.key}
        key={`objrefedit-${prop.key}`}
        disabled={isDisabled}
        variant={'standard'}
        onChange={handleChange}
        fullWidth
        autoComplete='off'
        inputProps={{ readOnly: canUpdate === false }}
        error={hasError() === true}
        style={errorStyle}
        multiline={!!prop?.rows && prop?.rows > 1}
        rows={prop?.rows ?? 1}
        sx={sx}
        InputProps={{
          ...(prop.icon && {
            startAdornment: (
              <Box sx={{ marginRight: '5px', marginTop: '5px' }}>
                <Icon icon={prop.icon} fontSize={17} />
              </Box>
            )
          })
        }}
      />
    )
  }
}

export default inputBase(ObjReferenceEditableControl)
