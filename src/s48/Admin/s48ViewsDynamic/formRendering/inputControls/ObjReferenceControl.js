import React from 'react'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'
// import MenuItem from '@mui/material/MenuItem'
//import { gqlGetById } from 'src/s48/Core/s48GQL/query/getById'
import inputBase from '../hocs/InputHOC'

class ObjReferenceControl extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      lookupObj: null,
      lookupValue: ''
    }
    //console.log('ObjRefControl props', this.props)
  }

  componentDidMount() {
    this.fetchObjectById() // Call the async function here
  }

  async fetchObjectById() {
    if (this?.props?.formObject && this?.props?.prop?.key) {
      //the lookup key is the key of the field that contains the obID of the object to look up
      const lookupObIdKey = this.props.prop?.lookup?.type ?? this.props.prop?.lookup?.key ?? this.props.prop.key
      //console.log(`ObjReferenceControl ${this?.props?.prop?.key}  lookupObIdKey`, lookupObIdKey)
      const objId = this.props.formObject[lookupObIdKey]

      const lookupObj = await this.props.fetchObject({ obId: objId })
      //console.log('ObjReferenceControl ${this?.props?.prop?.key} lookupObj', lookupObj)
      if (lookupObj) {
        this.setState({ lookupObj: lookupObj })

        const lookupValueKey =
          this.props?.prop?.lookup?.lookupValueKey ??
          this.props?.prop?.lookup?.optionLabel ??
          this.props?.prop?.lookup?.lookupKey
        //console.log('ObjReferenceControl ${this?.props?.prop?.key} lookupValueKey', lookupValueKey)
        const value = lookupObj?.[lookupValueKey] ?? '...' //the lookupValueKey is the key of the field in the looked up object that contains the value to display
        this.setState({ lookupValue: value })
      } else {
        console.log(`NO LOOkUP OBJECT FOUND for ${this?.props?.prop?.key}`)
        this.setState({ lookupValue: '' })
      }
    } else {
      this.setState({ lookupObj: null })
      this.setState({ lookupValue: '' })
    }

    // //console.log('objId', objId)
  }

  componentDidUpdate(prevProps) {
    // Handle prop changes
    if (prevProps.formObject !== this.props.formObject) {
      this.fetchObjectById()
      // You can update the state or handle new data here if necessary
    }
  }

  handleLinkClick = () => {
    console.log('ObjReferenceControl handleLinkClick', this.props)
    this.props.handleOpenWindowEdit()
  }

  getValue = () => {
    if (this.props?.prop?.lookup?.showLink === true) {
      return ''
    }
    return this.state?.lookupValue ?? ''
  }

  isReadOnly = () => {
    // console.log('ObjReferenceControl isReadOnly', {
    //   readonly: this.props?.prop?.readonly,
    //   allowEdit: this.props?.prop?.lookup?.allowEdit
    // })
    if (this.props?.prop?.readonly === true) {
      return true
    }
    if (this.props?.prop?.lookup?.allowEdit === true) {
      //console.log(`ObjReferenceControl allowEdit is true - setting readonly to false`)
      return false
    } else {
      return true
    }
  }

  getLabel = () => {
    if (this.state.showEditableLabel) {
      return '> Make Editable'
    }
    if (this.state.showOpenLabel) {
      return '> Open ' + this.props.prop.label
    }
    return this.props.label
  }

  render() {
    const { prop, sx } = this.props
    //solar:text-field-broken
    return (
      <Box
        sx={{
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}
      >
        <TextField
          name={`objRef-${prop.key}`}
          fullWidth
          variant='standard'
          inputProps={{ readOnly: this.isReadOnly() }}
          label={this.getLabel()}
          value={this.getValue()}
          sx={sx}
          InputProps={{
            startAdornment: (
              <>
                {this.props?.prop?.lookup?.allowEdit === true ? (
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
                ) : null}
                {this.props?.prop?.lookup?.showLink === true ? (
                  <InputAdornment position='start' disablePointerEvents={false}>
                    <Typography
                      component='span'
                      variant='body1'
                      sx={{
                        textDecoration: 'underline',
                        whiteSpace: 'nowrap',
                        cursor: 'pointer',
                        marginLeft: '5px',

                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: 'inline-block',
                        verticalAlign: 'bottom'
                      }}
                      onClick={this.handleLinkClick}
                      onMouseEnter={() => this.setState({ showOpenLabel: true })}
                      onMouseLeave={() => this.setState({ showOpenLabel: false })}
                      title={this.state?.lookupValue}
                    >
                      {this.state?.lookupValue}
                    </Typography>
                  </InputAdornment>
                ) : null}
              </>
            )
          }}
        />
      </Box>
    )
  }
}

export default inputBase(ObjReferenceControl)
