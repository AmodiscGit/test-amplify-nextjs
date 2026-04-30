// ** MUI Imports
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import ControlRenderer from '../ControlRenderer'
import Divider from '@mui/material/Divider'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

const ColumnsControl = (props) => {
  const { store, storeGlobal, dispatch, prop, setProperty, setProperties, ability, abilitiesCan, Components } = props
  const { formObject, selectedWfNodeObject, selectedWfLayoutObject, wfLayout } = store

  return (
    <Grid container spacing={5} sx={{ marginTop: '-20px' }}>
      {formObject && prop.controls ? (
        <>
          {prop.controls.map((column, index) => (
            <>
              <Grid item key={`grd-${column.key}|${index}`} xs={column.colsize}>
                <Grid container spacing={5}>
                  {column.controls ? (
                    <>
                      {column.controls.map((propDef, index) => (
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
                          abilitiesCan={abilitiesCan}
                        />
                      ))}</>
                  ) : null}
                </Grid>
              </Grid>
            </>
          ))}
        </>
      ) : null}
    </Grid>
  )
}

export default ColumnsControl
