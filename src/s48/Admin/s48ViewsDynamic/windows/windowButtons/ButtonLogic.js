import jsonLogic from 'json-logic-js'

//action is the action definition
export const runDisableLogic = ({ object, action, node }) => {
  if (action?.conditions && action.conditions !== '{}') {
    let parsedConditions = action.conditions
    try {
      parsedConditions = JSON.parse(action.conditions)
    } catch (error) {
      console.error(`Error parsing Action condition: ${action.conditions}`)
      console.warn('Logic will pass by default on condition parse failure.')
      return true
    }

    const data = {
      formData: object,
      node: node
    }

    return jsonLogic.apply(parsedConditions, data)
  }
  return true
}
