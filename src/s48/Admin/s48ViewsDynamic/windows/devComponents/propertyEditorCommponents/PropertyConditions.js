import { useEffect, useState } from 'react'
import JSONEditor from '../JSONEditor'

const PropertyConditions = props => {
  const { propData, applyJSONChanges } = props
  const [conditionsExpressionJSON, setConditionsExpressionJSON] = useState(null)

  useEffect(() => {
    if (!conditionsExpressionJSON) {
      setConditionsExpressionJSON(propData?.conditions?.expression ?? {})
    }
  }, [propData])

  const applyConditionsJSON = json => {}

  return (
    <div>
      <JSONEditor data={conditionsExpressionJSON} applyJSONChanges={applyConditionsJSON} />
    </div>
  )
}

export default PropertyConditions
