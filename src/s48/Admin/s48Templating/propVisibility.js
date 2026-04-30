import { runLogic } from 'src/s48/Utilities/logicUtils'

export const isVisibleCalc = ({ prop, formObject }) => {
  //propLog(prop, 'isVisibleCalc', prop)

  if (prop?.visible === false || prop?.visible?.value === false) {
    return false
  }

  if (prop?.visible?.required) {
    // required : [{propKey : "key"}, {propKey : "key2", value: "1"}]
    try {
      //console.log(`>>>>>>> ${prop.key} prop?.visible?.required`, prop?.visible?.required)
      //console.log(`>>>>>>> object`, formObject)
      let disableCount = 0
      prop?.visible?.required.forEach(req => {
        //so
        if (req.value) {
          if (req.value !== formObject[req.key]) {
            disableCount++
          }
        } else if (!formObject[req.key] || formObject[req.key] === '') {
          disableCount++
        }
      })
      if (disableCount > 0) {
        //propLog(prop, 'disabled (fieldOverrides)')
        ///console.log(`>>>>>>> do not render ${prop.key}`, false)
        return false
      }
    } catch (error) {
      console.error(`Error in isVisibleCalc (required array) prop; ${prop.key}`, error.message)
    }
  }

  if (prop?.visible?.conditions) {
    //propLog(prop, 'has prop visible conditions')

    const calc = runLogic(prop.visible.conditions, { formObject })
    //propLog(prop, 'calc result', calc)
    if (calc !== true) {
      //console.log('calc result us false - should hide', calc)
      return false
    }
  }
  //propLog(prop, 'isVisibleCalc default true ')
  return true
}

// //takes in the full prop the object being edited and the workflow node...
// export const isVisibleCalc = props => {
//   //this logic is repeated in workflowNodeMid for CHUNKS in template processing
//   const { prop, formObject } = props
//   if (prop?.visible?.value === false || prop?.visible === false) {
//     //console.log(`>>>>>>>  ${prop.key}  has prop prop?.visible?.value === false"`)
//     return false
//   }
//   if (prop?.visible?.required) {
//     // required : [{propKey : "key"}, {propKey : "key2", value: "1"}]
//     try {
//       //console.log(`>>>>>>> ${prop.key} prop?.visible?.required`, prop?.visible?.required)
//       //console.log(`>>>>>>> object`, formObject)
//       let disableCount = 0
//       prop?.visible?.required.forEach(req => {
//         //so
//         if (req.value) {
//           if (req.value !== formObject[req.key]) {
//             disableCount++
//           }
//         } else if (!formObject[req.key] || formObject[req.key] === '') {
//           disableCount++
//         }
//       })
//       if (disableCount > 0) {
//         //propLog(prop, 'disabled (fieldOverrides)')
//         ///console.log(`>>>>>>> do not render ${prop.key}`, false)
//         return false
//       }
//     } catch (error) {
//       console.error(`Error in isVisibleCalc (required array) prop; ${prop.key}`, error.message)
//     }
//   }

//   //TODO: add read abilities check

//   return true
// }
