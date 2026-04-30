// import { useEffect, useState, useRef } from 'react'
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
// import Icon from 'src/@core/components/icon'

// import * as storeFuncs from 'src/s48/Store/slices/common'

// const getItemProps = params => {
//   //Builds each individual rep control array
//   //correctly defines the key of the property by adding the
//   //repGroupName and the objectkey
//   //parses the logic to correct the keys
//   const controls = []
//   const { prop } = params
//   if (prop?.repcontrols) {
//     prop.repcontrols.forEach(control => {
//       let newPropdef = cloneDeep(control)
//       newPropdef.key = `subObs.${prop.repeater.repGroupName}.${params.key}.${control.key}`
//       if (control.type === 'CALC' || control.type === 'CALCTEXT') {
//         let logic = control?.calc?.logic
//         if (logic) {
//           if (prop?.repeater?.repGroupName) {
//             logic = logic.replace(/\[REPGROUP\]/g, prop?.repeater?.repGroupName)
//           }
//           if (params.key) {
//             logic = logic.replace(/\[REPID\]/g, params.key)
//           }
//           //console.log("Parsed logic", logic)
//           //console.log("Existing control array", newPropdef)
//           newPropdef.calc.logic = logic
//         }
//       }
//       controls.push(newPropdef)
//     })
//   }
//   //console.log("Panel props", controls)
//   return controls
// }

// export const SubRepeaterItem = props => {
//   //params.key is the objectId and the property name
//   //console.log(`SubRepeaterItem props`, props)
//   const dispatch = useDispatch()

//   const {
//     formObject,
//     storeGlobal,
//     store,
//     prop,
//     subObId,
//     index,
//     deleteConfirm,
//     setDeleteConfirm,
//     setProperty,
//     setProperties,
//     selectedWfLayoutObject,
//     Components,
//     ability,
//     abilitiesCan
//   } = props
//   const [open, setOpen] = useState(prop?.repeater?.open ?? true)
//   const [triggerRerender, setTriggerRerender] = useState(false)
//   const controlsRef = useRef(null)

//   useEffect(() => {
//     // Update controlsRef.current and trigger a re-render
//     const newControls = getItemProps({ key: subObId, prop: prop })
//     if (JSON.stringify(newControls) !== JSON.stringify(controlsRef.current)) {
//       controlsRef.current = newControls
//       //console.log(`item controls`, controlsRef.current);
//       // Toggle the state to force re-render
//       setTriggerRerender(prev => !prev)
//     }
//   }, [subObId, prop])

//   // useEffect(() => {
//   //   console.log(`useEffect [store.formObject]`, store.formObject)
//   //   setTriggerRerender(prev => !prev);
//   // }, [store.formObject])

//   const removeItem = () => {
//     console.log('Remove item', subObId)
//     console.log('prop?.repeater?.repGroupName', prop?.repeater?.repGroupName)
//     dispatch(
//       storeFuncs.deleteSubObject({
//         subObGroup: prop?.repeater?.repGroupName,
//         subObId: subObId,
//         stateName: store.stateName
//       })
//     )
//     setDeleteConfirm(null)
//   }

//   const getValue = (obj, path) => {
//     try {
//       return path.split('.').reduce((acc, part) => acc && acc[part], obj)
//     } catch (error) {
//       return 'NA'
//     }
//   }

//   const HeaderTitle = () => {
//     //console.log('Header title prop', props)
//     if (prop?.repeater?.headerFields) {
//       let headerText = null
//       prop.repeater.headerFields.forEach(fieldKey => {
//         const pathString = `${prop.repeater.repGroupName}.${subObId}.${fieldKey}`
//         let fieldValue = getValue(formObject.subObs, pathString)
//         if (headerText) {
//           headerText = `${headerText} || ${fieldValue}`
//         } else {
//           headerText = fieldValue
//         }
//       })

//       return <Typography>{headerText}</Typography>
//     } else {
//       return null
//     }
//   }

//   const handleCollapseToggle = () => {
//     setOpen(!open)
//   }

//   return (
//     <Card key={`subcard-${subObId}`} sx={{ marginTop: '5px' }}>
//       {prop?.repeater?.showHeader !== false && deleteConfirm === subObId ? (
//         <CardActions
//           disableSpacing
//           sx={{
//             padding: '0px',
//             backgroundColor: '#ff5c64',
//             height: '50px',
//             display: 'flex',
//             justifyContent: 'flex-end'
//           }}
//         >
//           <Button
//             sx={{ marginTop: '-10px', color: 'white' }}
//             variant='outline'
//             size='small'
//             onClick={() => setDeleteConfirm(null)}
//           >
//             Cancel
//           </Button>
//           <Button
//             sx={{ marginTop: '-10px', color: 'white' }}
//             variant='outline'
//             size='small'
//             onClick={() => removeItem()}
//           >
//             Confirm delete
//           </Button>
//         </CardActions>
//       ) : null}
//       {prop?.repeater?.showHeader !== false && deleteConfirm !== subObId ? (
//         <CardActions
//           disableSpacing
//           sx={{ backgroundColor: '#cfcfcf', height: '50px', display: 'flex', justifyContent: 'space-between' }}
//         >
//           {prop?.repeater?.headerFields ? (
//             <Typography sx={{ alignSelf: 'center', marginTop: '7px' }}>
//               <HeaderTitle {...props} />
//             </Typography>
//           ) : null}
//           <div>
//             {prop?.repeater?.showDelete !== false ? (
//               <IconButton aria-label='delete' sx={{ marginTop: '8px' }} onClick={() => setDeleteConfirm(subObId)}>
//                 <Icon icon='tabler:trash' />
//               </IconButton>
//             ) : null}
//             {prop?.repeater?.showCollapse !== false ? (
//               <IconButton
//                 aria-label='share'
//                 sx={{ marginTop: '8px', marginRight: '-20px' }}
//                 onClick={handleCollapseToggle}
//               >
//                 {open ? <Icon icon='octicon:chevron-up-12' /> : <Icon icon='octicon:chevron-down-12' />}
//               </IconButton>
//             ) : null}
//           </div>
//         </CardActions>
//       ) : null}
//       <Collapse in={open} timeout='auto' unmountOnExit>
//         <CardContent>
//           <Grid container spacing={2} sx={{ marginTop: '-30px' }}>
//             {controlsRef.current ? (
//               <>
//                 {controlsRef.current.map((propDef, index) => (
//                   <ControlRenderer
//                     key={`grd-${propDef.key}|${index}`}
//                     prop={propDef}
//                     setProperty={setProperty}
//                     setProperties={setProperties}
//                     formObject={store.formObject}
//                     store={store}
//                     storeGlobal={storeGlobal}
//                     dispatch={dispatch}
//                     layoutObject={selectedWfLayoutObject}
//                     Components={Components}
//                     ability={ability}
//                     abilitiesCan={abilitiesCan}
//                   />
//                 ))}
//               </>
//             ) : null}
//           </Grid>
//         </CardContent>
//       </Collapse>
//     </Card>
//   )
// }

// export default SubRepeaterItem
