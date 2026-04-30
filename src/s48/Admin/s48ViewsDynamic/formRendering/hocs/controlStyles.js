import { alpha } from '@mui/material/styles'

export const mapStyleToSx = (style, prop, theme) => {
  const sx = {}

  if (prop?.readonly === true) {
    sx['pointerEvents'] = 'none'
    sx['cursor'] = 'not-allowed'
    sx.backgroundColor = alpha(theme.palette['primary']['main'], 0.2)
  }

  if (prop?.type === 'CALCSIMPLE') {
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
  if (style.fieldSizing) sx['field-sizing'] = 'content' // for input text areas
  sx.padding = style.padding ?? '4px'

  return sx
}
