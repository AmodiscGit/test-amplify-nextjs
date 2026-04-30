import React from 'react'
import TextField from '@mui/material/TextField'
import Box from '@mui/material/Box'
import Icon from 'src/@core/components/icon'
import inputBase from '../hocs/InputHOC'
import { parseTemplate } from 'src/s48/Utilities/templateStringParser'
import InputMask from 'react-input-mask'

class TextInputControl extends React.PureComponent {
  constructor(props) {
    super(props)
    this.autoGrowContainerRef = React.createRef()
  }

  componentDidMount() {
    this.autoResizeTextarea()
  }

  componentDidUpdate(prevProps) {
    if (prevProps.value !== this.props.value) {
      this.autoResizeTextarea()
    }
  }

  autoResizeTextarea() {
    try {
      const root = this.autoGrowContainerRef?.current
      if (!root) return
      const ta = root.querySelector('textarea')
      if (!ta) return
      // Reset height to measure scrollHeight accurately then set.
      ta.style.height = 'auto'
      ta.style.overflow = 'hidden'
      ta.style.resize = 'none'
      ta.style.height = ta.scrollHeight + 'px'
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('TextInputControl autoResize failed', e)
    }
  }

  render() {
    const { label, value, prop, winId, setProperty, isDisabled, hasError, errorStyle, canUpdate, sx } = this.props

    const hasTemplate = typeof prop?.textTemplate === 'string' && prop.textTemplate.trim().length > 0
    const hasMask = !hasTemplate && typeof prop?.mask === 'string' && prop.mask.trim().length > 0
    const normalizedMask = hasMask ? prop.mask.trim() : ''
    const isOpenEndedLower = hasMask && /^\*a$/.test(normalizedMask)
    const isOpenEndedUpper = hasMask && /^\*A$/.test(normalizedMask)
    const isOpenEndedDigits = hasMask && /^\*9$/.test(normalizedMask)
    const openEndedLowerThenUpperMatch = hasMask ? normalizedMask.match(/^\*a-([A]+)$/) : null
    const isOpenEndedLowerThenUpper = !!openEndedLowerThenUpperMatch
    const upperFixedLen = isOpenEndedLowerThenUpper ? openEndedLowerThenUpperMatch[1].length : 0

    // Map custom mask tokens to react-input-mask tokens
    // - 1 -> 9 (digit)
    // - a (lowercase enforced), A (uppercase enforced), * (alphanumeric)
    const buildLibraryMask = maskStr => {
      if (!maskStr) return ''
      // Warn (dev) on unsupported open-ended prefixes like "*a" or "**" (react-input-mask is fixed-length)
      // We still proceed by leaving '*' as a single position token.
      try {
        if (/\*a|\*\*/.test(maskStr)) {
          // eslint-disable-next-line no-console
          console.warn(
            'TextInputControl: open-ended segments like "*a" or "**" are not supported by react-input-mask; treating * as a single position token.'
          )
        }
      } catch {}
      return maskStr.replace(/1/g, '9')
    }

    const libMask =
      hasMask && !isOpenEndedLower && !isOpenEndedUpper && !isOpenEndedDigits && !isOpenEndedLowerThenUpper
        ? buildLibraryMask(prop.mask)
        : ''

    // New: auto-growing multiline support (Option 1)
    // If consumer sets prop.multiline === true (and no mask), we use MUI's autosize via minRows/maxRows.
    // Backward compatible: existing "rows" still yields fixed height when multiline flag not provided.
    const isAutoGrowMultiline = prop?.multiline === true && !hasMask
    const minRows = isAutoGrowMultiline ? prop?.minRows ?? prop?.rows ?? 2 : undefined
    // For full expansion (no internal scroll) allow unlimited when no explicit maxRows provided.
    const maxRows = isAutoGrowMultiline ? prop?.maxRows : undefined

    // Enforce case based on mask at each position (A -> upper, a -> lower)
    const applyCaseToMaskedValue = (val, mask) => {
      if (!val || !mask) return val || ''
      const arr = val.split('')
      const len = Math.min(arr.length, mask.length)
      for (let i = 0; i < len; i++) {
        const m = mask[i]
        if (m === 'A') arr[i] = (arr[i] || '').toUpperCase()
        else if (m === 'a') arr[i] = (arr[i] || '').toLowerCase()
      }
      return arr.join('')
    }

    // Sanitize value for pattern '*a-AAAA...' (any-length lowercase, hyphen, fixed uppercase len)
    const sanitizeLowerHyphenUpper = (val, upperLen) => {
      const raw = (val || '').toString()
      const lettersHyphen = raw.replace(/[^A-Za-z-]+/g, '')
      let lowerRaw = ''
      let upperRaw = ''
      const hyphenIdx = lettersHyphen.indexOf('-')
      if (hyphenIdx >= 0) {
        lowerRaw = lettersHyphen.slice(0, hyphenIdx)
        upperRaw = lettersHyphen.slice(hyphenIdx + 1)
      } else {
        const firstUpper = lettersHyphen.search(/[A-Z]/)
        if (firstUpper >= 0) {
          lowerRaw = lettersHyphen.slice(0, firstUpper)
          upperRaw = lettersHyphen.slice(firstUpper)
        } else {
          lowerRaw = lettersHyphen
          upperRaw = ''
        }
      }
      const lower = lowerRaw.replace(/[^A-Za-z]+/g, '').toLowerCase()
      let upper = upperRaw.replace(/[^A-Za-z]+/g, '').toUpperCase()
      if (upperLen > 0) upper = upper.slice(0, upperLen)
      if (upper.length > 0) return `${lower}-${upper}`
      return hyphenIdx >= 0 ? `${lower}-` : lower
    }

    const handleChange = evt => {
      if (hasTemplate) return // read-only when using template
      try {
        let v = evt.target.value
        if (hasMask) {
          if (isOpenEndedLower) {
            v = (v || '').replace(/[^A-Za-z]+/g, '').toLowerCase()
          } else if (isOpenEndedUpper) {
            v = (v || '').replace(/[^A-Za-z]+/g, '').toUpperCase()
          } else if (isOpenEndedDigits) {
            v = (v || '').replace(/[^0-9]+/g, '')
          } else if (isOpenEndedLowerThenUpper) {
            v = sanitizeLowerHyphenUpper(v, upperFixedLen)
          } else {
            v = applyCaseToMaskedValue(v, libMask)
          }
        }
        // Optionally store raw (unmasked) value if requested via prop.maskRaw === true
        if (hasMask && prop?.maskRaw === true && libMask) {
          // Strip all non-token literal characters from mask: keep only digits/letters entered
          // Determine literal chars in mask by replacing tokens with placeholder and removing placeholders
          const literalChars = (prop.mask || '')
            .replace(/1|9|a|A|\*/g, '')
            .split('')
            .filter(c => c && /[^a-zA-Z0-9]/.test(c))
          let raw = v
          if (literalChars.length) {
            const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            const re = new RegExp(literalChars.map(esc).join('|'), 'g')
            raw = v.replace(re, '')
          }
          setProperty(prop.key, raw, prop)
        } else {
          setProperty(prop.key, v, prop)
        }
      } catch (error) {
        console.error('Error handling setting property', error.message)
      }
    }

    // When textTemplate exists, compute display from form object without persisting
    let displayValue = value || ''
    if (hasTemplate) {
      const formObj =
        this.props.formObject ||
        this.props.formObj ||
        this.props.obj ||
        this.props.form ||
        this.props.data ||
        this.props.record ||
        this.props.store?.formObject ||
        {}
      try {
        displayValue = parseTemplate(prop.textTemplate, { data: formObj, ...formObj }) || ''
      } catch {
        displayValue = ''
      }
    }

    // If open-ended lowercase mask, use custom filtering (not supported by fixed-length masks)
    if (isOpenEndedLower) {
      const filtered = (value || '').replace(/[^A-Za-z]+/g, '').toLowerCase()
      return (
        <TextField
          label={label}
          value={filtered}
          name={prop.key}
          key={`txtinput-${prop.key}`}
          disabled={isDisabled}
          variant={'standard'}
          onChange={handleChange}
          fullWidth
          autoComplete='off'
          inputProps={{
            readOnly: canUpdate === false || prop?.readonly === true,
            inputMode: 'text',
            pattern: '[a-z]*'
          }}
          error={hasError() === true}
          style={errorStyle}
          multiline={false}
          rows={1}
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

    // If open-ended uppercase mask (e.g. '*A')
    if (isOpenEndedUpper) {
      const filtered = (value || '').replace(/[^A-Za-z]+/g, '').toUpperCase()
      return (
        <TextField
          label={label}
          value={filtered}
          name={prop.key}
          key={`txtinput-${prop.key}`}
          disabled={isDisabled}
          variant={'standard'}
          onChange={handleChange}
          fullWidth
          autoComplete='off'
          inputProps={{
            readOnly: canUpdate === false || prop?.readonly === true,
            inputMode: 'text',
            pattern: '[A-Z]*'
          }}
          error={hasError() === true}
          style={errorStyle}
          multiline={false}
          rows={1}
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

    // If open-ended digits mask (e.g. '*9')
    if (isOpenEndedDigits) {
      const filtered = (value || '').replace(/[^0-9]+/g, '')
      return (
        <TextField
          label={label}
          value={filtered}
          name={prop.key}
          key={`txtinput-${prop.key}`}
          disabled={isDisabled}
          variant={'standard'}
          onChange={handleChange}
          fullWidth
          autoComplete='off'
          inputProps={{
            readOnly: canUpdate === false || prop?.readonly === true,
            inputMode: 'numeric',
            pattern: '[0-9]*'
          }}
          error={hasError() === true}
          style={errorStyle}
          multiline={false}
          rows={1}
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

    // If open-ended lowercase followed by '-' and fixed uppercase len (e.g. '*a-AAAA')
    if (isOpenEndedLowerThenUpper) {
      const filtered = sanitizeLowerHyphenUpper(value || '', upperFixedLen)
      return (
        <TextField
          label={label}
          value={filtered}
          name={prop.key}
          key={`txtinput-${prop.key}`}
          disabled={isDisabled}
          variant={'standard'}
          onChange={handleChange}
          fullWidth
          autoComplete='off'
          inputProps={{
            readOnly: canUpdate === false || prop?.readonly === true,
            inputMode: 'text'
          }}
          error={hasError() === true}
          style={errorStyle}
          multiline={false}
          rows={1}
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

    // If a mask is supplied (and no template), wrap TextField with InputMask
    if (hasMask) {
      const formatChars = { 9: '[0-9]', a: '[A-Za-z]', A: '[A-Za-z]', '*': '[A-Za-z0-9]' }
      const maskedValue = applyCaseToMaskedValue(value || '', libMask)
      return (
        <InputMask
          mask={libMask}
          value={maskedValue}
          onChange={handleChange}
          maskChar={null}
          formatChars={formatChars}
          beforeMaskedValueChange={(newState, oldState) => {
            const nextVal = applyCaseToMaskedValue(newState.value, libMask)
            return { ...newState, value: nextVal }
          }}
        >
          {inputProps => (
            <TextField
              {...inputProps}
              label={label}
              name={prop.key}
              key={`txtinput-${prop.key}`}
              disabled={isDisabled}
              variant={'standard'}
              fullWidth
              autoComplete='off'
              inputProps={{
                ...(inputProps.inputProps || {}),
                readOnly: canUpdate === false || prop?.readonly === true
              }}
              error={hasError() === true}
              style={errorStyle}
              multiline={false}
              rows={1}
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
          )}
        </InputMask>
      )
    }

    return (
      <div ref={isAutoGrowMultiline ? this.autoGrowContainerRef : undefined} style={{ width: '100%' }}>
        <TextField
          label={label}
          value={displayValue}
          name={prop.key}
          key={`txtinput-${prop.key}`}
          disabled={isDisabled}
          variant={'standard'}
          onChange={e => {
            handleChange(e)
            if (isAutoGrowMultiline) {
              // Slightly defer to ensure value applied then measure
              requestAnimationFrame(() => this.autoResizeTextarea())
            }
          }}
          fullWidth
          autoComplete='off'
          inputProps={{ readOnly: hasTemplate || canUpdate === false || prop?.readonly === true }}
          error={hasError() === true}
          style={errorStyle}
          multiline={isAutoGrowMultiline || (!!prop?.rows && prop?.rows > 1)}
          rows={isAutoGrowMultiline ? undefined : prop?.rows ?? 1}
          minRows={minRows}
          maxRows={maxRows}
          sx={{
            ...(sx || {}),
            ...(isAutoGrowMultiline && {
              '& .MuiInputBase-root': { alignItems: 'stretch' },
              '& .MuiInputBase-inputMultiline': { overflow: 'hidden !important' }
            })
          }}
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
      </div>
    )
  }
}

export default inputBase(TextInputControl)
