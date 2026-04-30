// import { useState, useEffect, useRef, forwardRef } from 'react'
// import { useDispatch } from 'react-redux'
// import { cloneDeep } from 'lodash'
// import IconButton from '@mui/material/IconButton'
// import TextField from '@mui/material/TextField'
// import InputLabel from '@mui/material/InputLabel'
// import FormControl from '@mui/material/FormControl'
// import Select from '@mui/material/Select'
// import Tooltip from '@mui/material/Tooltip'
// import Typography from '@mui/material/Typography'
// import Box from '@mui/material/Box'
// import Grid from '@mui/material/Grid'
// import Link from 'next/link'
// import Button from '@mui/material/Button'
// import Fade from '@mui/material/Fade'
// import Dialog from '@mui/material/Dialog'
// import DialogContent from '@mui/material/DialogContent'
// import DialogActions from '@mui/material/DialogActions'

// import Tab from '@mui/material/Tab'
// import TabList from '@mui/lab/TabList'
// import TabPanel from '@mui/lab/TabPanel'
// import TabContext from '@mui/lab/TabContext'

// import { isEqual, template } from 'lodash'

// import FormControlLabel from '@mui/material/FormControlLabel'
// import Checkbox from '@mui/material/Checkbox'
// import Icon from 'src/@core/components/icon'

// import JSONEditor from './JSONEditor'
// import ValidationEditor from './ValidationEditor'
// import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'

// const Transition = forwardRef(function Transition(props, ref) {
//   return <Fade ref={ref} {...props} />;
// });

// export const InputControlQuickEditDialog = (props) => {
//   const dispatch = useDispatch()
//   const { store, storeFuncs, prop, showEditDialog, setShowEditDialog } = props
//   //console.log(`InputControlQuickEditDialog storeFuncs`, storeFuncs)
//   const propObj = useRef(null)
//   const templateOriginalAsObj = useRef(null) //the original full template that the prop is in

//   const [editTab, setEditTab] = useState('STANDARD')
//   const [anchorEl, setAnchorEl] = useState(null)
//   const [chunkObject, setChunkObject] = useState(null) //the whole chunk object...

//   const [propEdit, setPropEdit] = useState(null) //the property we can edit
//   const [nodeFieldOverrides, setNodeFieldOverrides] = useState({})
//   const [originTemplateObject, setOriginTemplateObject] = useState(null) //the full template we can edit
//   const [isEdited, setIsEdited] = useState(false)

//   useEffect(() => {
//     console.log(`Input control edit useEffect`, prop)

//     const getChunkObject = async () => {
//       const chunkObjResult = await gqlAPI.gqlAPIGetById(prop?.chunkId)
//       console.log("chunkObject", chunkObjResult.object)
//       if (chunkObjResult.object) {
//         setChunkObject(chunkObjResult.object)
//         let template = null
//         try {
//           template = JSON.parse(chunkObjResult.object?.template)
//           setOriginTemplateObject(template)
//           setCurrentTemplateRefObj(template)
//         } catch (error) {
//           console.error(`Error in chunk template parse...`)
//         }
//       }
//     }
//     if (prop?.chunkId) {
//       getChunkObject()
//     }
//   }, [prop?.chunkId, prop?.key])

//   useEffect(() => {
//     if (store?.selectedWfNodeObject) {
//       // console.log("wf node props:", store?.selectedWfNodeObject.props)

//       // const nodeFieldOverridesStr = store.selectedWfNodeObject?.templatefieldoverrides
//       // console.log("nodeFieldOverrides", nodeFieldOverridesStr)
//       // setNodeFieldOverrides(nodeFieldOverridesStr)
//     }
//   }, [store?.selectedWfNodeObject])

//   useEffect(() => {
//     if (chunkObject) {
//       console.log("useEffect setting prop", chunkObject)
//     }

//     // propObj.current = cloneDeep(prop) //want to change this and get from the chunk as the prop may be modified by the nod
//     // const propMod = { ...prop }
//     // // delete propMod.chunkId
//     // // delete propMod.chunkName
//     // setPropEdit(propMod)
//   }, [chunkObject])

//   //this is immutable - it should only be set once..
//   //its used to compare to see if there has been an edit
//   const setCurrentTemplateRefObj = (templateAsObj) => {
//     if (!templateOriginalAsObj.current) {
//       templateOriginalAsObj.current = { ...templateAsObj }
//       console.log("set to templateOriginal.current", templateOriginalAsObj.current)
//     }
//   }

//   const applyPropertyEdits = (value) => {
//     //console.log("Apply property edits", value)
//     const template = originTemplateObject
//     const index = template.findIndex(prop => prop.key === value.key)
//     //console.log("prop found in template at", index)
//     if (index !== -1) {
//       template[index] = value
//     }
//     setPropEdit(value)
//     setOriginTemplateObject(template)
//   }

//   const applyTemplateEdits = (value) => {
//     //console.log("Apply template edits", value)
//     const workingProp = value.find(property => property.key === propEdit.key)
//     //console.log("Template edit. Working prop", workingProp)
//     setPropEdit(workingProp)
//     setOriginTemplateObject(value)
//   }

//   const handleChange = (propKey, value) => {
//     const editableProp = { ...propEdit }
//     editableProp[propKey] = value
//     applyPropertyEdits(editableProp)
//   }

//   const handleDialogClose = () => {
//     setShowEditDialog(false)
//   }

//   const tabChange = (event, value) => {
//     setEditTab(value)
//   }

//   const handleSave = async () => {
//     try {
//       const templateAsString = JSON.stringify(originTemplateObject)
//       //console.log("templateAsString", templateAsString)
//       chunkObject.template = templateAsString
//       //console.log("chunkObject", chunkObject)
//       dispatch(storeFuncs.setProcessingText({ data: "Reloading form" }))
//       //processing text set back to null in workflow renderer
//       await gqlAPI.gqlAPISaveObject(chunkObject)
//       await dispatch(storeFuncs.getAndSelectObject({ obId: store.selectedObject.obId }))
//       setShowEditDialog(false)
//     } catch (error) {
//       console.log("Error saving changes", error.message)
//     }

//     //templateObject.template = template
//   }

//   return (
//     <Dialog
//       fullWidth
//       open={showEditDialog}
//       maxWidth='lg'
//       scroll='body'
//       onClose={handleDialogClose}
//       onBackdropClick={handleDialogClose}
//       TransitionComponent={Transition}
//       PaperProps={{
//         style: {
//           position: 'absolute',
//           top: -15,
//           right: -5,
//           width: '950px',
//           maxHeight: '96vh', // Set maximum height to 100% of the viewport height
//           overflowY: 'auto', // Enable vertical scrolling
//         },
//       }}
//     >
//       <DialogContent
//         sx={{
//           position: 'relative',
//           pb: theme => `${theme.spacing(4)} !important`,
//           px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(5)} !important`],
//           pt: theme => [`${theme.spacing(4)} !important`, `${theme.spacing(5.5)} !important`],
//           overflow: 'visible',
//           zIndex: 100000
//         }}
//       >
//         <IconButton size='small' onClick={handleDialogClose} sx={{ position: 'absolute', right: '1rem', top: '1rem' }}>
//           <Icon icon='tabler:x' />
//         </IconButton>
//         <Box sx={{ mb: 4, textAlign: 'center' }}>
//           <Typography variant='h5' sx={{ mb: 3 }}>
//             Edit '{prop.label}' in '{chunkObject?.templatename ?? 'Unknown chunk'}'
//           </Typography>
//           <TabContext value={editTab}>
//             <TabList onChange={tabChange} aria-label='simple tabs example'>
//               <Tab value='STANDARD' label='General' />
//               <Tab value='VALIDATION' label='Validation' />
//               <Tab value='PERMS' label='Permissions' />
//               <Tab value='NODEFIELDS' label='Node Overrides' />
//               <Tab value='PROPJSON' label='Property JSON' />
//               <Tab value='ORIGIN' label='Origin Template' />
//             </TabList>
//             <TabPanel value='STANDARD'>
//               <Grid container spacing={4}>
//                 <Grid item xs={6}>
//                   <TextField
//                     fullWidth
//                     //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
//                     label={`property key`}
//                     name={`input-propkey`}
//                     variant="standard"
//                     key={`input-${prop.key}`}
//                     data-key={`input-${prop.key}`}
//                     defaultValue={prop.key}
//                     value={propEdit?.key}
//                     inputProps={{ readOnly: true }}
//                     //onChange={handleChange}
//                     //onFocus={handleFocus}
//                     helperText={'The unique key of the property'} />
//                 </Grid>
//                 <Grid item xs={6}>
//                   <TextField
//                     fullWidth
//                     //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
//                     label={`property label`}
//                     name={`input-proplabbel`}
//                     variant="standard"
//                     key={`input-${prop.key}-label`}
//                     data-key={`input-${prop.key}-label`}
//                     defaultValue={prop.label}
//                     value={propEdit?.label}
//                     onChange={(e) => handleChange('label', e.target.value)}
//                     //onFocus={handleFocus}
//                     helperText={'The Label that will appear for the property'} />
//                 </Grid>
//                 <Grid item xs={4}>
//                   <FormControl variant='standard' fullWidth style={{ position: 'relative' }} sx={{ marginTop: "20px" }}>
//                     <InputLabel htmlFor={`selecttype-${prop.key}`}>type</InputLabel>
//                     <Select
//                       native
//                       id={`selecttype-${prop.key}`}
//                       fullWidth
//                       label={`type`}
//                       defaultValue={prop?.type ?? `STR`}
//                       onChange={(e) => handleChange('type', e.target.value)}
//                     // helperText={`The type of edit field`}// Make space for the IconButton
//                     >
//                       <option value="STR">String</option>
//                       <option value="NUM">Numeric</option>
//                       <option value="BOOL">Boolean</option>
//                       <option value="CALC">Calculated</option>
//                       <option value="CALCTEXT">Calculated text</option>
//                       <option value="OBJLOOKUP">Object lookup</option>
//                       <option value="LOOKUP">Basic lookup</option>
//                       <option value="DATEPICK">Date picker</option>
//                       <option value="DATEDISP">Date display</option>
//                       <option value="URLDISP">Url display</option>
//                       <option value="JSON">JSON</option>
//                       <option value="FILE">File Manager</option>
//                     </Select>
//                   </FormControl>

//                   {/* <TextField
//                     fullWidth
//                     sx={{ marginTop: "20px" }}
//                     //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
//                     label={`property type`}
//                     name={`input-proptype`}
//                     variant="standard"
//                     key={`input-${prop.key}-type`}
//                     data-key={`input-${prop.key}-type`}
//                     defaultValue={prop.type}
//                     onChange={(e) => handleChange('type', e.target.value)}
//                   //onFocus={handleFocus}
//                   /> */}
//                 </Grid>
//                 <Grid item xs={4}>
//                   <FormControl variant='standard' fullWidth style={{ position: 'relative' }} sx={{ marginTop: "20px" }}>
//                     <InputLabel htmlFor={`selectcolsize-${prop.key}`}>property column size 1 to 12</InputLabel>
//                     <Select
//                       native
//                       id={`selectcolsize-${prop.key}`}

//                       fullWidth
//                       label={`property column size 1 to 12`}
//                       defaultValue={prop?.colsize}
//                       value={propEdit?.colsize}
//                       onChange={(e) => handleChange('colsize', parseInt(e.target.value))}
//                       helperText={`A value of 1 to 12`}// Make space for the IconButton
//                     >
//                       <option value="12" label="12">12</option>
//                       <option value="11" label="11">11</option>
//                       <option value="10" label="10">10</option>
//                       <option value="9" label="9">9</option>
//                       <option value="8" label="8">8</option>
//                       <option value="7" label="7">7</option>
//                       <option value="6" label="6">6</option>
//                       <option value="5" label="5">5</option>
//                       <option value="4" label="4">4</option>
//                       <option value="3" label="3">3</option>
//                       <option value="2" label="2">2</option>
//                       <option value="1" label="1">1</option>

//                     </Select>
//                   </FormControl>

//                 </Grid>
//                 <Grid item xs={4}>
//                   <div style={{ display: 'flex', flexDirection: 'column' }}>
//                     <FormControlLabel
//                       sx={{ marginTop: "20px" }}
//                       control={
//                         <Checkbox
//                           checked={false}
//                         //onChange={handleChange}
//                         />
//                       }
//                       label={`is read only`}
//                     />
//                   </div>
//                 </Grid>
//                 <Grid item xs={12}>
//                   <TextField
//                     fullWidth
//                     sx={{ marginTop: "20px" }}
//                     //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
//                     label={`info text`}
//                     name={`input-infotext`}
//                     variant="standard"
//                     key={`input-${prop.key}-infotext`}
//                     data-key={`input-${prop.key}-infotext`}
//                     defaultValue={prop?.infotext}
//                     value={propEdit?.infotext}
//                     onChange={(e) => handleChange('infotext', e.target.value)}
//                   //onFocus={handleFocus}
//                   />
//                 </Grid>
//                 <Grid item xs={12}>
//                   <TextField
//                     fullWidth
//                     sx={{ marginTop: "20px" }}
//                     //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
//                     label={`tooltip`}
//                     name={`input-tooltip`}
//                     variant="standard"
//                     key={`input-${prop.key}-tooltip`}
//                     data-key={`input-${prop.key}-tooltip`}
//                     defaultValue={prop?.tooltip}
//                     value={propEdit?.tooltip}
//                     onChange={(e) => handleChange('tooltip', e.target.value)}
//                   //onFocus={handleFocus}
//                   />
//                 </Grid>
//               </Grid>
//             </TabPanel>
//             <TabPanel value='VALIDATION' sx={{ width: '100%' }}>

//               <ValidationEditor prop={prop} />

//             </TabPanel>
//             <TabPanel value='NODEFIELDS' sx={{ width: '100%' }}>
//               <JSONEditor object={nodeFieldOverrides} setObject={setNodeFieldOverrides} />
//             </TabPanel>
//             <TabPanel value='PROPJSON' sx={{ width: '100%' }}>
//               <JSONEditor object={propEdit} setObject={applyPropertyEdits} />
//             </TabPanel>
//             <TabPanel value='ORIGIN' sx={{ width: '100%' }}>
//               <Grid container spacing={1}>
//                 <Grid item xs={12}>
//                   <Link href={`/sy/formtemplatechunks/${prop?.chunkId}`} passHref>
//                     Go to template chunk {chunkObject?.templatename}
//                   </Link>
//                   {originTemplateObject ? (
//                     <JSONEditor object={originTemplateObject} setObject={applyTemplateEdits} />
//                   ) : null}
//                 </Grid>
//               </Grid>
//             </TabPanel>
//           </TabContext>
//         </Box>
//       </DialogContent >
//       <DialogActions
//         sx={{
//           justifyContent: 'center',
//           px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
//           pb: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
//         }}
//       >
//         <Button variant='outlined' color='secondary' onClick={handleDialogClose}>
//           Cancel
//         </Button>
//         <Button variant='contained' sx={{ mr: 1 }} onClick={handleSave} disabled={false}>
//           Save changes
//         </Button>
//       </DialogActions>
//     </Dialog >
//   )
// }

// export default InputControlQuickEditDialog
