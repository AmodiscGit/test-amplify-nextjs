// //Control to repeat a template of sub objects...
// //need the Add text...
// //where the repeat data is coming from... (subObs.XXX)// array name...
// //will create array if it does not exist...
// //max items
// import { useEffect, useState } from 'react'
// import { cloneDeep } from 'lodash'
// // ** MUI Imports
// import Stack from '@mui/material/Stack'
// import Card from '@mui/material/Card'
// import Box from '@mui/material/Box'
// import CardActions from '@mui/material/CardActions'
// import CardContent from '@mui/material/CardContent'
// import Collapse from '@mui/material/Collapse'
// import IconButton from '@mui/material/IconButton'
// import Typography from '@mui/material/Typography'
// import CardHeader from '@mui/material/CardHeader'
// import Button from '@mui/material/Button'
// import Grid from '@mui/material/Grid'
// import ControlRenderer from '../ControlRenderer'
// import { useDispatch } from 'react-redux'

// // ** Icon Imports
// import Icon from 'src/@core/components/icon'
// //import { Typo } from '../ControlRendererDesign';
// import SubRepeaterItem from './SubRepeaterItem'

// const SubRepeaterControl = props => {
//   const { store, setProperty, setProperties, storeGlobal, prop, ability, abilitiesCan, Components } = props
//   const { formObject, selectedWfNodeObject, selectedWfLayoutObject, wfLayout } = store

//   const [deleteConfirm, setDeleteConfirm] = useState(null)
//   const [collapsedState, setCollapsedState] = useState({})

//   const dispatch = useDispatch()

//   useEffect(() => {
//     //console.log("Repeater for array", prop?.repGroupName)
//     //console.log("Repeater formObject", formObject)
//     if (prop?.repeater?.repGroupName) {
//       if (!formObject.subObs[prop?.repeater?.repGroupName]) {
//         setProperty(`subObs.${prop?.repeater?.repGroupName}`, {})
//       }
//     }
//     //console.log("Repeater formObject", formObject)
//   }, [prop?.repeater?.repGroupName])

//   useEffect(() => {
//     //console.log("prop.repGroupName", prop.repGroupName)
//     //console.log("formObject.subObs", formObject.subObs)
//     //console.log("formObject.subObs[prop.repGroupName]", formObject.subObs[prop.repGroupName])
//   }, [formObject.subObs[prop?.repeater?.repGroupName]])

//   const getNewId = () => {
//     let dateNum = Date.now()
//     let result = ''
//     while (dateNum > 0) {
//       // Calculate the character position and prepend it to the result
//       let charCode = 65 + (--dateNum % 26) // 65 is the charCode for 'A'
//       result = String.fromCharCode(charCode) + result
//       dateNum = Math.floor(dateNum / 26)
//     }
//     return result
//   }

//   const handleCollapseToggle = () => {}

//   const currentLength = () => {
//     return Object.keys(formObject.subObs[prop?.repeater?.repGroupName])?.length ?? 0
//   }

//   const addNewItem = () => {
//     const newId = getNewId()
//     setProperty(`subObs.${prop.repeater.repGroupName}.${newId}.id`, newId)
//   }

//   return (
//     <Stack spacing={2} key={`subrep-${prop.key}`}>
//       {formObject.subObs &&
//         formObject.subObs[prop?.repeater?.repGroupName] &&
//         Object.keys(formObject.subObs[prop?.repeater?.repGroupName]).map(
//           (
//             key,
//             index //key will be the id of the object
//           ) => (
//             <SubRepeaterItem
//               key={`subrep-${prop.key}-${index}`}
//               {...props}
//               deleteConfirm={deleteConfirm}
//               setDeleteConfirm={setDeleteConfirm}
//               subObId={key}
//             />
//           )
//         )}
//       {prop?.repeater?.showAdd !== false ? <Button onClick={addNewItem}>Add item</Button> : null}
//     </Stack>
//   )
// }

// export default SubRepeaterControl
