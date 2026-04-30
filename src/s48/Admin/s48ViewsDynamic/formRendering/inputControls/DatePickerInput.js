// import { useState, useEffect, forwardRef } from 'react'

// //**MUI */
// import FormControl from '@mui/material/FormControl'
// import { useTheme } from '@mui/material/styles'
// import DatePicker from 'react-datepicker'
// import Fade from '@mui/material/Fade'
// import IconButton from '@mui/material/IconButton'
// import Tooltip from '@mui/material/Tooltip'
// import Icon from 'src/@core/components/icon'
// import TextField from '@mui/material/TextField'
// import { formatDateTemplate } from 'src/s48/Core/s48Utilities/timeUtils'

// // ** Third Party Imports
// import DatePickerWrapper from 'src/@core/styles/libs/react-datepicker'
// import subDays from 'date-fns/subDays'
// import addDays from 'date-fns/addDays'

// // ** Custom Component Imports
// import CustomInput from './PickersCustomInput'
// import InputEditButton from '../adminControls/InputEditButton'

// const Transition = forwardRef(function Transition(props, ref) {
//   return <Fade ref={ref} {...props} />
// })

// export const DatePickerInput = (props) => {
//   const { storeGlobal, store, formObject, setProperty, prop, canUpdate, ability } = props
//   const [minDate, setMinDate] = useState(new Date())
//   const [isHovered, setIsHovered] = useState(false)
//   const [selectedDate, _setSelectedDate] = useState(null)
//   const [showEditDialog, setShowEditDialog] = useState(false)

//   useEffect(() => {
//     //console.log("DATAPICKER canUpdate", canUpdate)
//     //console.log("DATEPICKER useEffect prop?.validation?.mindate", prop?.validation?.mindate)
//     if (prop?.validation?.mindate) {
//       if (prop?.validation?.mindate?.basedate) {
//         const minDate = getMinDate(prop)
//         setMinDate(minDate)
//       }
//     }
//   }, [prop?.validation?.mindate])

//   useEffect(() => {
//     if (formObject) {
//       const dateValue = formObject[prop.key];
//       if (dateValue) {
//         const dateObject = new Date(dateValue);
//         _setSelectedDate(dateObject);
//       } else {
//         _setSelectedDate(prop?.defaultValue ?? null);
//       }
//     }
//   }, [formObject]);

//   const isWeekday = date => {
//     if (prop?.filterweekends === true) {
//       const day = date.getDay();
//       return day !== 0 && day !== 6; // 0 = Sunday, 6 = Saturday
//     }
//     return true
//   }

//   const hasError = () => {
//     return store?.formValidation?.propMessages?.[prop.key] !== undefined
//   }

//   const getMinDate = (prop) => {
//     let baseDate = new Date()
//     let days = 0
//     if (prop?.validation?.mindate?.basedate) {
//       try {
//         const baseDateProp = prop.validation.mindate.basedate
//         const dateAsIso = replaceProperties(baseDateProp, store)
//         //console.log("")
//         baseDate = new Date(dateAsIso)
//         //console.log("Base date as date", baseDate)
//       } catch (error) {
//         console.error("DatePicker could not pass min date minDate property")
//       }
//     }
//     if (prop?.validation?.mindate?.days) {
//       try {
//         days = parseInt(prop?.validation?.mindate?.days)
//         //console.log("Days", days)
//       } catch (error) {
//         console.error("DatePicker could not pass min date days property")
//       }
//     }

//     const newDate = new Date(baseDate)
//     newDate.setDate(newDate.getDate() + days)
//     // console.log("minDate result", newDate)
//     return newDate;
//   }

//   function getValueByPath(obj, path) {
//     const result = path.split('.').reduce((acc, part) => acc && acc[part], obj);
//     //console.log(result)
//     return result
//   }

//   function replaceProperties(str, obj) {
//     console.log(str)
//     const regex = /\$\{(.+?)\}/g;
//     return str.replace(regex, (_, path) => {
//       // console.log(path)
//       const value = getValueByPath(obj, path);
//       return value != null ? value : '';
//     });
//   }

//   const setSelectedDate = (value) => {
//     _setSelectedDate(value)
//     setProperty(prop.key, value, prop)
//   }
//   const theme = useTheme()
//   const { direction } = theme
//   const popperPlacement = direction === 'ltr' ? 'bottom-start' : 'bottom-end'

//   if (canUpdate !== true) {
//     return (
//       <TextField
//         fullWidth

//         label={`${prop?.label ?? prop.key}`}
//         name={`input-${prop.key}`}
//         variant="standard"
//         inputProps={{ readOnly: true }}
//         key={`input-${prop.key}`}
//         value={formatDateTemplate(selectedDate, 'dd - DD mm YY')}
//         helperText={prop?.helpertext}
//       />
//     )
//   } else {
//     return (
//       <div style={{ display: 'flex', alignItems: 'center' }} >
//         <DatePickerWrapper style={hasError() ? { backgroundColor: '#FDC9C9 ', paddingLeft: '4px', paddingRight: '4px' } : {}}>
//           <FormControl variant='standard' >
//             <DatePicker
//               autoComplete="off"
//               id='min-date'
//               key={`datepick-${prop.key}-${formObject.vid}`}
//               variant='standard'
//               selected={selectedDate}
//               minDate={minDate}

//               filterDate={isWeekday}
//               popperPlacement={popperPlacement}
//               onChange={(date) => setSelectedDate(date)}
//               readOnly={canUpdate === false}
//               customInput={<CustomInput
//                 label={`${prop?.label ?? prop.key} ${canUpdate === false ? '(read only)' : ''}`}
//               />}
//               dateFormat="dd/MM/yyyy"
//             //helperText={store?.formValidation?.propMessages?.[prop.key] ?? prop?.helpertext}
//             /></FormControl>
//         </DatePickerWrapper>
//         {
//           prop?.infotext ? (
//             <Tooltip title={prop.infotext}>
//               <IconButton color="primary" size="small" sx={{ mt: 4 }}>
//                 <Icon icon='clarity:info-solid' />
//               </IconButton>
//             </Tooltip>
//           ) : null
//         }
//         {storeGlobal.devMode === true ? (
//           <InputEditButton {...{ store, storeGlobal, prop, showEditDialog, setShowEditDialog, isHovered, ability }} />
//         ) : null}
//       </div>
//     )
//   }

// }

// export default DatePickerInput
