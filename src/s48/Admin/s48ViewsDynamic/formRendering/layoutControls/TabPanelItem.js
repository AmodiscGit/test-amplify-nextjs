import { useState, useEffect } from 'react'
import TabPanel from '@mui/lab/TabPanel'
import Grid from '@mui/material/Grid'
import ControlRenderer from '../ControlRenderer'


export const TabPanelItem = (props) => {
  const { store, storeGlobal, dispatch, formObject, setProperty, setProperties, tab, selectedWfLayoutObject, ability, abilitiesCan, Components } = props
  console.log(`TabPanelItem`, tab)
  return (
    <TabPanel value={tab.key}>
      {
        formObject && tab.controls ? (
          <Grid container spacing={5}>
            {tab.controls.map((propDef, index) => (
              <ControlRenderer key={`grd-${propDef.key}|${index}`}
                prop={propDef}
                setProperty={setProperty}
                setProperties={setProperties}
                formObject={formObject}
                store={store}
                storeGlobal={storeGlobal}
                dispatch={dispatch}
                layoutObject={selectedWfLayoutObject}
                Components={Components}
                ability={ability}
                abilitiesCan={abilitiesCan} />
            ))}
          </Grid>) : null
      }
    </TabPanel>

  )
}

export default TabPanelItem
