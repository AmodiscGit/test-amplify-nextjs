// ** React Imports
import { useEffect, useState, forwardRef, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';

// ** MUI Imports
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';

import Fade from '@mui/material/Fade';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Icon from 'src/@core/components/icon'

import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import LinkAddLookupTable from './LinkAddLookupTable';
import LinkAddSelectedTable from './LinkAddSelectedTable';
import { TextField } from '@mui/material';

const Transition = forwardRef(function Transition(props, ref) {
  return <Fade ref={ref} {...props} />;
});

const LinkAddItemDialog = (props) => {
  // const dispatch = useDispatch();
  // const theme = useTheme();
  const { store, showDialog, setShowDialog, prop, existingLinks, refreshList } = props;
  const [processingTxt, setProcessingTxt] = useState(null)
  const [searchQuery, setSearchQuery] = useState(null)
  const [allData, setAllData] = useState(null)
  const [searchList, setSearchList] = useState(null)
  const _included = useRef([])
  const [includeList, _setIncludeList] = useState([])

  const setIncludeList = (value) => {
    //console.log(`setIncludeList _included.current`, _included.current)

    _setIncludeList(value)
  }

  //console.log(`LinkAddItemDialog props`, props)
  //console.log(`LinkAddItemDialog existingLinks`, existingLinks)

  useEffect(() => {
    const getData = async () => {
      //console.log(`getData called`)
      if (prop?.linklist?.lookupNameSpace && !allData) {
        const query = await gqlAPI.gqlAPIListByNameSpaceAndName(prop?.linklist?.lookupNameSpace)
        if (query.objects.length) {
          setAllData(query.objects)
        }
      }
    }
    getData()
  }, [])


  useEffect(() => {
    const reduceData = async () => {
      if (allData && allData.length) {
        let filteredByExistingLinks = allData.filter(aItem => !existingLinks.some(bItem => bItem.obId === aItem.obId));
        let filteredByIncludeList = filteredByExistingLinks.filter(aItem => !includeList.some(bItem => bItem.obId === aItem.obId));
        let finalList = filteredByIncludeList;
        // Apply search filter
        if (searchQuery) {
          finalList = finalList.filter((obj) => obj.s48FreeText.indexOf(searchQuery) > -1);
        }
        setSearchList(finalList);
      }
    };

    // console.log(`useEffect triggered: includeList size`, includeList.length);
    reduceData();
  }, [allData, includeList, searchQuery]); // Only add necessary dependencies


  const handleAddClick = (item) => {
    _included.current.push(item)
    setIncludeList([..._included.current]);
  }

  const handleRemoveClick = (item) => {
    const updatedList = _included.current.filter(incItem => incItem.obId !== item.obId);
    _included.current = updatedList;
    setIncludeList([..._included.current]);
  }

  const handleClose = () => {
    setShowDialog(false)
  };

  const handleSave = async () => {
    if (includeList.length && store?.formObject) {
      setProcessingTxt('Saving changes')
      for (const index in includeList) {
        console.log('linkItem', includeList[index])
        await gqlAPI.gqlAPIAddLinkToObject(
          store.formObject.obId,
          includeList[index].obId,
          prop?.linklist?.reason ?? prop.key,
          '',
          ''
        )
      }
      refreshList()

    } else {
      console.log(`No save includeList`, includeList)
      console.log(`No save store?.formObject`, store?.formObject)
    }
    setProcessingTxt(null)
    setShowDialog(false)
  }

  const debounce = (func, delay) => {
    let debounceTimer
    return function (...args) {
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(() => func.apply(this, args), delay)
    }
  }

  const applyFilter = (value) => {
    //console.log(`applyFilter`, value)
    setSearchQuery(value)
  }

  const debouncedApplyFilter = debounce(applyFilter, 300)

  return (
    <Dialog
      fullWidth
      open={showDialog}
      maxWidth='lg'
      scroll='body'
      onClose={handleClose}
      onBackdropClick={handleClose}
      TransitionComponent={Transition}
      PaperProps={{
        style: {
          background: 'linear-gradient(to bottom, #ffffff, #f7f7f7)',
          position: 'absolute',
          top: -20,
          right: - 20, // Aligns the modal to the right
          height: 'calc(100vh - 30px)', // Makes the modal take the full height of the window
          width: '975px', // Adjust width as needed
          overflow: 'hidden'
        },
      }}
    >
      <DialogContent
        sx={{
          position: 'relative',
          height: 'calc(100% - 50px)',
          overflow: 'hidden',
          zIndex: 100000
        }}
      >
        <Typography sx={{ marginBottom: '20px' }}>{prop?.label ?? `NEW ITEM`}</Typography>
        {processingTxt ? (
          <Alert severity='info' icon={<Icon icon="svg-spinners:270-ring" />} variant="filled" >{processingTxt}</Alert>
        ) : (<>
          {includeList.length ? (
            <LinkAddSelectedTable items={includeList} {...props} handleRemoveClick={handleRemoveClick} />) : (
            null
            // <Grid container spacing={6.5}>
            //   <Grid item xs={12} sx={{ padding: '10px' }}>
            //     <Alert severity='info' >You have no selected items.</Alert>
            //   </Grid>
            // </Grid>
          )}

          <Grid container spacing={6.5}>
            {!includeList.length ? (
              <Grid item xs={12} sx={{ padding: '10px', marginBottom: '-35px' }}>
                <Alert severity='info' variant="outlined" icon={<Icon icon="bx:search" />}  >Select items to link from the list below.</Alert>
              </Grid>) : null}
            <Grid item xs={12} sx={{ padding: '10px' }}>
              <TextField
                placeholder='Search'
                variant="outlined"
                onChange={(evt) => debouncedApplyFilter(evt.target.value)}
                fullWidth />     </Grid>
          </Grid> {!searchList ?
            (<Alert severity='info' icon={<Icon icon="svg-spinners:270-ring" />} variant="filled" >Loading lookup items...</Alert>)
            :
            (<LinkAddLookupTable items={searchList} {...props} handleAddClick={handleAddClick} />)
          }
        </>
        )}
      </DialogContent>
      <DialogActions
        sx={{
          justifyContent: 'center',
          px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
          pb: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
        }}
      >
        {!processingTxt ? (<Grid container spacing={2}> <Grid item xs={6}>
          <Button variant='outlined' fullWidth color='secondary' >
            Cancel
          </Button>
        </Grid>
          <Grid item xs={6}>
            <Button variant='contained'
              onClick={handleSave}
              fullWidth sx={{ mr: 1 }}
              disabled={!includeList?.length}>
              Save & Close
            </Button>
          </Grid>
        </Grid>) : null}

      </DialogActions>
    </Dialog >
  );
};

export default LinkAddItemDialog;
