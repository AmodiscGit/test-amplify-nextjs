import React, { useEffect, useState, memo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Stack from '@mui/system/Stack'
import Alert from '@mui/material/Alert'
import * as objectFuncs from 'src/s48/Store/slices/objects'
import { makeEmptyObject } from 'src/s48/Core/s48Object/objects/objectFactory'
import EventSubscriber from 'src/s48/Admin/s48ViewsDynamic/EventSubscription'
//import WindowForm from 'src/s48/Admin/s48ViewsDynamic/windows/WindowForm'
import WindowEditor from 'src/s48/Admin/s48ViewsDynamic/windows/WindowEditor'

import { moveOrInsertProp } from 'src/s48/Admin/s48Templating/templateUtils'

import TemplateDesignerDialog from './TemplateDesignerDialog'

const TemplateDesigner = props => {
  const dispatch = useDispatch()
  const { formObject, openModal, closeModal, isOpen } = props
  //console.log('TemplateDesigner props', props)
  const store = useSelector(state => state.global)
  //console.log('TemplateDesigner store', store)

  const [mockObject, setMockObject] = useState(null)

  const [editKey, setEditKey] = useState(null)

  useEffect(() => {
    if (!mockObject) {
      const initializeMock = async () => {
        //console.log('TemplateDesigner initializeMock...')
        const nameSpace = props.formObject.obId.split('||')[1]
        const _mockObject = await makeEmptyObject('NONE', nameSpace, 'Mock object')
        _mockObject.obId = `MOCK||${nameSpace}`
        setMockObject(_mockObject)
        dispatch(objectFuncs.setFormObjectState({ data: _mockObject }))
        //TODO: pass in the actual template as an option
      }
      initializeMock()
    }
  }, [mockObject, props.formObject.obId, dispatch])

  useEffect(() => {
    if (mockObject) {
      try {
        //console.log('TemplateDesigner renderTemplateMock', props.formObject.properties)
        const templateObject = JSON.parse(props.formObject.properties)
        dispatch(objectFuncs.renderTemplateMock({ mockObject: mockObject, template: templateObject }))
      } catch (e) {}
    }
  }, [mockObject, props.formObject.properties])

  const updateProperties = data => {
    console.log('Update from object.properties')
  }

  const dialogUpdate = obj => {
    console.log(`obj from dialog`, obj)
    //onUpdate(obj)
    //setItemEdits(obj)
  }

  const handlePropertyEditEvent = event => {
    console.log('TemplateDesigner handlePropertyEditEvent', event)
    handleOpenModal(event.params)
  }

  const handleOpenModal = controlKey => {
    openModal(
      <TemplateDesignerDialog
        {...props}
        controlKey={controlKey}
        moduleConfig={null}
        show={isOpen}
        item={formObject?.properties}
        setItem={updateProperties}
        dialogUpdate={dialogUpdate}
      />
    )
  }

  const mockTemplateEdit = params => {
    //console.log('TemplateDesigner mockEdit', params)
    //console.log('TemplateDesigner JSON', props.formObject.properties)

    const alteration = moveOrInsertProp({
      jsonArray: props.formObject.properties,
      movingKey: params.movingKey,
      targetKey: params?.targetKey,
      position: params?.position,
      newObject: params?.newObject
    })

    console.log('TemplateDesigner alteration', alteration)
    const alteredJSON = JSON.stringify(alteration)

    dispatch(objectFuncs.setProperty({ obId: props.formObject.obId, key: 'properties', value: alteredJSON }))

    //TODO: Pass through the new altered JSON to the store - its ephemeral for now
    //dispatch(objectFuncs.renderTemplateMock({ template: alteration, nameSpace: mockObject.nameSpace }))
    //needs to take the params and edit the JSON in the metadata object
    //will then need to render and alter the template in the store (state.objects.objectTemplates[obId])
  }

  return (
    <Stack>
      <Alert severity='warning'>This is the template editor. The data is all mock data</Alert>
      {mockObject ? (
        <>
          <EventSubscriber target={`TemplateDesigner//${mockObject.obId}`} handler={handlePropertyEditEvent} />
          <WindowEditor
            {...props}
            obId={mockObject.obId}
            winId={mockObject.obId}
            isMock={true}
            mockEdit={mockTemplateEdit}
          />
        </>
      ) : null}
    </Stack>
  )
}

export default memo(TemplateDesigner, (prevProps, nextProps) => {
  return prevProps.formObject === nextProps.formObject
})
