import { useEffect, useState, useRef, memo } from 'react'
import { useLists } from 'src/s48/Admin/s48Hooks/appHooks'
import ObjectLookupInputPopperDisplay from './ObjectLookupInputPopperDisplay'

const ObjectLookupInputPopper = memo(
  props => {
    const {
      prop,
      formObject,
      open,
      popperRef,
      nameSpace,
      anchorEl,
      optionValueKey,
      optionLabelKey,
      handleChange,
      handleClickOutside
    } = props

    //console.log(`ObjectLookupInputPopper render. props`, props)

    const lookupData = useLists({
      listType: 'nameSpaceLists',
      primaryKey: nameSpace,
      filterKey: prop.lookup?.listFilterKey,
      filterValue: formObject?.[prop.lookup?.listFilterValueKey]
    })

    const prevObjectsRef = useRef()

    useEffect(() => {
      if (
        lookupData?.objects &&
        (prevObjectsRef.current !== lookupData.objects ||
          lookupData.objects.length !== (prevObjectsRef.current?.length || 0))
      ) {
        //setFilteredOptions(lookupData.objects)
        prevObjectsRef.current = lookupData.objects
        //console.log('lookupData.objects', lookupData.objects)
      }
    }, [lookupData.objects])

    // return null

    return (
      <ObjectLookupInputPopperDisplay
        open={open}
        popperRef={popperRef} // Pass popperRef to ObjectLookupInputPopperDisplay
        anchorEl={anchorEl} // Pass anchorEl to ObjectLookupInputPopperDisplay
        lookupList={lookupData.objects}
        optionValueKey={optionValueKey}
        optionLabelKey={optionLabelKey}
        handleChange={handleChange}
        handleClickOutside={handleClickOutside}
      />
    )
  },
  (prevProps, nextProps) =>
    prevProps.open === nextProps.open &&
    prevProps.anchorEl === nextProps.anchorEl &&
    // prevProps.nameSpace === nextProps.nameSpace &&
    // prevProps.optionValueKey === nextProps.optionValueKey &&
    // prevProps.optionLabelKey === nextProps.optionLabelKey &&
    prevProps.lookupData?.objects === nextProps.lookupData?.objects
)

export default ObjectLookupInputPopper
