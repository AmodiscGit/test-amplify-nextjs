// import React, { createContext, useContext, useState, memo } from 'react';
// import { useDispatch } from 'react-redux';
// import IconButton from '@mui/material/IconButton';
// import Tooltip from '@mui/material/Tooltip';
// import Icon from 'src/@core/components/icon';
// import InputEditButton from '../adminControls/InputEditButton';

// // Context to provide base input functionalities to child components
// const BaseInputContext = createContext();

// export const useBaseInput = () => useContext(BaseInputContext);

// const BaseInputComponent = (props) => {
//   //console.log("BaseInputComponent props in xxxx", props)
//   const { prop, store, storeGlobal, ability, children } = props

//   const dispatch = useDispatch()
//   const [isHovered, setIsHovered] = useState(false);
//   const [showEditDialog, setShowEditDialog] = useState(false);

//   const hasError = store?.formValidation?.propMessages?.[prop.key] !== undefined;

//   const setProperty = (key, value, propMetaData = null) => {
//     console.log("WorflowRenderForm setProperty Called", key, value, propMetaData)
//     dispatch(storeFuncs.setFormObjectProperty({ key, value, propMetaData, stateName: store.stateName }))
//   }

//   const contextValue = {
//     ...props,
//     hasError,
//     setProperty,
//   };

//   const handleMouseEnter = () => setIsHovered(true);
//   const handleMouseLeave = () => setIsHovered(false);

//   return (
//     <BaseInputContext.Provider value={contextValue}>
//       <div style={{ display: 'flex', alignItems: 'center' }}
//         onMouseEnter={handleMouseEnter}
//         onMouseLeave={handleMouseLeave}>
//         {hasError && (
//           <Tooltip title={store?.formValidation?.propMessages?.[prop.key]} placement="left">
//             <IconButton color="error" size="small" sx={{ mt: 4, ml: -6 }}>
//               <Icon icon='clarity:error-solid' />
//             </IconButton>
//           </Tooltip>
//         )}
//         {children}
//         {storeGlobal?.devMode === true && (
//           <InputEditButton {...{
//             store, storeGlobal, prop, showEditDialog, setShowEditDialog, isHovered, ability
//           }} />
//         )}
//       </div>
//     </BaseInputContext.Provider>
//   );
// };

// export const BaseInput = memo(BaseInputComponent);
