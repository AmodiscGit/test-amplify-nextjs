import React from 'react'
import numeral from 'numeral'
import jsonLogic from 'json-logic-js'
import inputBase from '../hocs/InputHOC'
import debounce from 'lodash/debounce'
import isEqual from 'lodash/isEqual'
import crypto from 'crypto'

import TextField from '@mui/material/TextField'
import Tooltip, { TooltipProps, tooltipClasses } from '@mui/material/Tooltip'
import { styled } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import { buildLogic } from './CalculationLogic'
import { makeObjectFromData } from 'src/s48/Core/s48Object/objects/objectFactory'

function objectToHash(object) {
  const data = JSON.stringify(object)
  const hash = crypto.createHash('sha256').update(data).digest('hex')
  return hash
}

class CalculationControl extends React.Component {
  constructor(props) {
    super(props)
    if (props.prop.key === 'tfloadsperweek') {
      console.log(`CONSTRUCTOR`, props)
    }
    this.state = {
      proxyFormObject: props.formObject.clone(),
      displayValue: '',
      dependencies: {},
      lastDependenciesHash: '',
      lastParsedLogic: null
    }
  }

  componentDidMount() {
    this.calculateAndUpdate()
  }

  setProxyFormObject = () => {
    console.log('setProxyFormObject')
    makeObjectFromData(this.props.store.formObject)
      .then(proxyFormObject => {
        this.setState({ proxyFormObject })
      })
      .catch(error => {
        console.error('Failed to create proxied form object', error)
        // Handle errors as needed
      })
  }

  componentDidUpdate(prevProps) {
    const { prop, formObject } = this.props
    if (prop.key === 'tfloadsperweek') {
      //console.log(`componentDidUpdate formObjectState`, this.state.formObjectState)
      //console.log(`componentDidUpdate store`, this.props.store)
      console.log(`componentDidUpdate store formObject`, this.props.store.formObject)
      if (this.props.store.formObject.vid !== this.state.proxyFormObject.vid) {
        this.setProxyFormObject()
      }
      //
      console.log(`componentDidUpdate proxiedFormObject`, this.state.proxyFormObject)

      //console.log(`componentDidUpdate props`, this.props)
      //console.log(`componentDidUpdate formObject`, this.props.formObject)
    }

    if (!isEqual(prevProps.formObject, formObject) || prevProps.prop.calc.logic !== prop.calc.logic) {
      this.setProxyFormObject()
      this.calculateAndUpdate()
    }
  }

  buildData = () => ({
    ...this.props.store.formObject.props.reduce((acc, { key, value }) => ({ ...acc, [key]: value }), {}),
    formData: this.state.proxyFormObject,
    node: this.props.store.selectedWfNodeObject,
    wfRoot: this.props.store.selectedWorkflowRoot
  })

  calculateAndUpdate = () => {
    const data = this.buildData()
    let parsedLogic = this.state.lastParsedLogic

    if (!parsedLogic || this.props.prop.calc.logic !== JSON.stringify(parsedLogic)) {
      try {
        parsedLogic = JSON.parse(this.props.prop.calc.logic)
        if (parsedLogic !== this.state.lastParsedLogic) {
          this.setState({ lastParsedLogic: parsedLogic }, () => {
            this.performCalculation(data, parsedLogic)
          })
        } else {
          this.performCalculation(data, parsedLogic)
        }
      } catch (error) {
        console.error(`Error parsing logic: ${error.message}`)
        return
      }
    } else {
      this.performCalculation(data, parsedLogic)
    }
  }

  performCalculation = (data, parsedLogic) => {
    //console.log(`performCalculation`, this.props.prop.key)
    if (typeof parsedLogic === 'number') {
      //console.log(`performCalculation handleDirectNumberResult`, this.props.prop.key)
      this.handleDirectNumberResult(parsedLogic)
      return
    }

    const dep = buildLogic(parsedLogic, data)
    const currentHash = objectToHash(dep)

    if (this.state.lastDependenciesHash !== currentHash) {
      this.setState(
        {
          lastDependenciesHash: currentHash,
          dependencies: dep
        },
        () => this.debouncedCalculation(data, parsedLogic)
      )
    } else {
      this.debouncedCalculation(data, parsedLogic)
    }
  }

  handleDirectNumberResult = value => {
    let calcDisplay = this.getResultDisplay(value)

    if (this.props.prop.calc.persist && value !== this.state.proxyFormObject[this.props.prop.key]) {
      if (this.props.prop.key === 'tfloadsperweek') {
        //console.log(`handleDirectNumberResult persisting value...`, value);
        //console.log(`handleDirectNumberResult persisting key...`, this.props.prop.key);
        //console.log(`handleDirectNumberResult persisting formObject value...`, this.props.formObject[this.props.prop.key]);
        //console.log(`handleDirectNumberResult persisting formObject `, this.props.store.formObject);
      }

      //could be that the vlue is a number
      // this.props.setProperty(this.props.prop.key, value, this.props.prop);
    }

    // if (this.state.displayValue !== calcDisplay) {
    //   this.setState({ displayValue: calcDisplay });
    // }
  }

  getResultDisplay = value => {
    if (this.props.prop?.calc?.format && !isNaN(value)) {
      try {
        return `${this.props.prop?.calc?.currency ?? ''}${numeral(value).format(this.props.prop.calc.format)}`
      } catch (error) {
        console.error('Could not format calc number', error.message)
        return value.toString()
      }
    } else {
      return value.toString()
    }
  }

  debouncedCalculation = debounce((data, parsedLogic) => {
    const result = this.runLogic(data, parsedLogic)
    const resultStr = result !== null ? result.toString() : '---'
    let calcDisplay = this.getResultDisplay(resultStr)
    if (this.props.prop.calc.persist && resultStr !== this.state.proxyFormObject[this.props.prop.key]) {
      this.props.setProperty(this.props.prop.key, resultStr, this.props.prop)
    }
    this.setState({
      displayValue: calcDisplay
    })
  }, 25)

  runLogic = (data, parsedLogic) => {
    try {
      return jsonLogic.apply(parsedLogic, data)
    } catch (error) {
      console.error(`Error in calculation: ${error.message}`)
      return '---'
    }
  }

  render() {
    const { prop, hasError, errorStyle, storeGlobal, formObject } = this.props
    const { displayValue, dependencies } = this.state

    const HtmlTooltip = styled(({ className, ...props }) => <Tooltip {...props} classes={{ popper: className }} />)(
      ({ theme }) => ({
        [`& .${tooltipClasses.tooltip}`]: {
          backgroundColor: '#f5f5f9',
          color: 'rgba(0, 0, 0, 0.87)',
          maxWidth: 220,
          fontSize: theme.typography.pxToRem(12),
          border: '1px solid #dadde9'
        }
      })
    )

    if (storeGlobal.devMode !== true) {
      return (
        <TextField
          fullWidth
          label={`${prop?.label ?? prop.key}`}
          variant='filled'
          size='small'
          readOnly={true}
          inputProps={{
            style: {
              fontWeight: prop?.style?.bold ? 'bold' : 'normal',
              color: prop?.calc?.color ?? 'black',
              textAlign: 'right'
            }
          }}
          value={displayValue}
          helperText={prop?.helpertext}
          error={hasError() === true}
          style={errorStyle}
        />
      )
    } else {
      return (
        <HtmlTooltip
          title={
            <React.Fragment>
              <Typography color='inherit'>Calculation dependencies:</Typography>
              {JSON.stringify(dependencies)}
              <br />
              Stored Value: {formObject[prop.key]}
            </React.Fragment>
          }
        >
          <TextField
            fullWidth
            label={`${prop?.label ?? prop.key}`}
            variant='filled'
            size='small'
            readOnly={true}
            inputProps={{
              style: {
                fontWeight: prop?.style?.bold ? 'bold' : 'normal',
                color: prop?.calc?.color ?? 'black',
                textAlign: 'right'
              }
            }}
            value={displayValue}
            helperText={prop?.helpertext}
            error={hasError() === true}
            style={errorStyle}
          />
        </HtmlTooltip>
      )
    }
  }
}

export default inputBase(CalculationControl)
