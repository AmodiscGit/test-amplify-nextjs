export const parseAndEvaluateExpression = (
  expr,
  data,
  { treatNullAsZero = false, errorResult = null, errorMessage = '' } = {}
) => {
  //console.log(`>>>> parseAndEvaluateExpression... expr`, { expr, data })
  const parsedExpression = parseExpression(expr, data)
  //console.log(`>>>> parseAndEvaluateExpression... parsedExpression`, parsedExpression)
  const result = evaluateExpression(parsedExpression, { treatNullAsZero, errorResult, errorMessage })
  return result
}

export const evaluateExpression = (expr, { treatNullAsZero = false, errorResult = null, errorMessage = '' } = {}) => {
  try {
    if (!treatNullAsZero && /\bnull\b/g.test(expr)) {
      return { result: errorResult, status: errorMessage || 'Invalid expression: contains null' }
    }

    const sanitized = treatNullAsZero ? expr.replace(/\bnull\b/g, '0') : expr
    if (sanitized.trim().startsWith('{') || sanitized.trim().startsWith('[')) {
      try {
        const parsedJSON = JSON.parse(sanitized)
        return { result: parsedJSON, status: 'ok' }
      } catch (jsonErr) {
        return { result: errorResult, status: errorMessage || jsonErr.message }
      }
    }
    const safePattern = /^[0-9+\-*/().\s]+$/
    if (!safePattern.test(sanitized)) {
      return { result: errorResult, status: errorMessage || 'Invalid expression' }
    }

    const result = Function(`return ${sanitized}`)()
    return { result, status: 'ok' }
  } catch (e) {
    return { result: errorResult, status: errorMessage || e.message }
  }
}

export const parseExpression = (expr, data) => {
  return expr.replace(/\$\{(?:data\.)?(\w+)}/g, (match, key) => {
    const value = data[key]
    const num = parseFloat(value)
    return Number.isNaN(num) ? value : num
  })
}
