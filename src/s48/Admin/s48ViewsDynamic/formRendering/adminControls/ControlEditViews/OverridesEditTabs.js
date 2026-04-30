// import { useState } from 'react'
// import { useDispatch } from 'react-redux'
// import Typography from '@mui/material/Typography'
// import Box from '@mui/material/Box'
// import Grid from '@mui/material/Grid'
// import Tab from '@mui/material/Tab'
// import TabList from '@mui/lab/TabList'
// import TabPanel from '@mui/lab/TabPanel'
// import TabContext from '@mui/lab/TabContext'

// import * as storeFuncs from 'src/s48/Store/slices/common'

// import OverridesCommon from './OverridesCommon'
// import JSONEditor from './JSONEditor'
// //import ValidationCommon from './ValidationCommon'

// import { cloneDeep } from 'lodash'

// export const OverridesEditTabs = props => {
//   const { store } = props
//   const dispatch = useDispatch()
//   const prop = store?.propEditing?.editProp
//   const [propertyTab, setPropertyTab] = useState('GENERAL')

//   //sets properties at the root of the prop definition
//   // const setRootPropValue = (key, value) => {
//   //   const editable = cloneDeep(store.propEditing.editProp)
//   //   if (key === 'visible') {
//   //     editable['visible'] = { value: value }
//   //   } else if (key === 'hidden') {
//   //     editable['hidden'] = { value: value }
//   //   } else {
//   //     editable[key] = value
//   //   }
//   //   console.log(`setRootPropValue prop post edit change...`, editable)
//   //   dispatch(storeFuncs.updateProperty({ prop: editable, stateName: store.stateName }))
//   // }

//   //for setting the whole editProp object NOT an idividual prop definition
//   const setEditProperty = value => {
//     // console.log(`OriginalPropertyEdit setEditProperty`, value)
//     // dispatch(storeFuncs.updateProperty({ prop: value, stateName: store.stateName }))
//   }

//   const tabChange = (event, value) => {
//     setPropertyTab(value)
//   }

//   return (
//     <Box sx={{ display: 'flex' }}>
//       <TabContext value={propertyTab}>
//         <Box sx={{}}>
//           <TabList
//             orientation='vertical'
//             onChange={tabChange}
//             sx={{
//               '.MuiTabs-flexContainer': {
//                 flexDirection: 'column'
//               },
//               marginLeft: '-10px',
//               width: '100%' // Adjust the width as needed
//             }}
//           >
//             <Tab
//               value='GENERAL'
//               label='General'
//               sx={{
//                 '& .MuiTab-wrapper': {
//                   flexDirection: 'row',
//                   justifyContent: 'flex-end',
//                   textAlign: 'right',
//                   width: '100%'
//                 }
//               }}
//             />
//             <Tab value='VALIDATION' label='Validation' />
//             <Tab value='PERMISSIONS' label='Permissions' />
//             {/* {prop?.type === 'LOOKUP' ? (
//               <Tab value='LOOKUP' label='Lookup' />
//             ) : null} */}
//             {/* {prop?.type === 'CALC' ? (
//               <Tab value='CALC' label='Calculated' />
//             ) : null} */}
//             {/* {prop?.type === 'OBJLOOKUP' ? (
//               <Tab value='OBJLOOKUP' label='Obj Lookup' />
//             ) : null} */}
//             {/* <Tab value='TRANSFORMS' label='TRANSFORMS' /> */}
//             <Tab value='PROPJSON' label='PROPERTY JSON' />
//             <Tab value='JSON' label='JSON' />
//           </TabList>
//         </Box>
//         <TabPanel value='GENERAL' sx={{ width: '100%' }}>
//           {store?.propEditing?.editProp ? <OverridesCommon store={store} /> : null}
//         </TabPanel>
//         <TabPanel value='VALIDATION' sx={{ width: '100%', padding: '10px' }}>
//           {/* {store?.propEditing?.editProp ? (<ValidationCommon prop={store.propEditing.editProp} store={store} />) : null} */}
//         </TabPanel>
//         <TabPanel value='PROPJSON' sx={{ width: '100%', maxHeight: 'calc(100vh - 300px)', overflow: 'auto' }}>
//           {store?.propEditing?.editPropOverride ? (
//             <JSONEditor object={store.propEditing.editPropOverride} returnObject={setEditProperty} />
//           ) : null}
//         </TabPanel>
//         <TabPanel value='JSON' sx={{ width: '100%', maxHeight: 'calc(100vh - 300px)', overflow: 'auto' }}>
//           {store?.propEditing?.originalOverrides ? (
//             <JSONEditor object={store.propEditing.originalOverrides} returnObject={setEditProperty} />
//           ) : null}
//         </TabPanel>
//       </TabContext>
//     </Box>
//   )
// }

// export default OverridesEditTabs
