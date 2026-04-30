import React, { useMemo } from 'react'
import { Typography } from '@mui/material'
import { useWindows } from '../../s48Hooks/appHooks'
import useWindowStyles from './WindowStyles'

import ScrollArea from '../ScrollableArea'
import ChatControl from '../chat/ChatControl'
//import WindowForm from './WindowForm'
import HistoryTable from '../objectControls/HistoryTable'
import RawProperties from './devComponents/RawProperties'
import WindowEditor from './WindowEditor'
import WorkflowGoDiagram from '../../s48ViewsSystem/workflowEditor/WorkflowGoDiagram'

const MemoizedHistoryTable = React.memo(HistoryTable)

export const WindowContent = props => {
  //console.log(`WindowContent render (which we dont mind as long as the contents does not)`, props.id)
  const { id } = props
  const windowHook = useWindows(id)

  const localProcessingMessage = null //TODO PUT IN WINDOW SPECIFIC STATE

  const handleMouseDown = () => {}

  const { windowContentStyle, overlayStyles } = useWindowStyles({})

  const memoizedOutput = useMemo(() => {
    return (
      <div
        style={{ ...windowContentStyle, display: 'flex', flexDirection: 'column', minHeight: 0 }}
        onMouseDown={handleMouseDown}
      >
        {localProcessingMessage ? <div style={overlayStyles} /> : null}
        <ScrollArea style={{ flex: '1 1 auto', minHeight: 0 }}>
          {/* DATA.. RENDER FORM */}
          {windowHook.selectedBarTab === 'DATA' && <WindowEditor {...props} />}
          {windowHook.selectedBarTab === 'WORKFLOW' && props?.id ? (
            <WorkflowGoDiagram
              obId={props?.id}
              containerStyle={{ top: '70px', height: '100%', backgroundColor: 'paper' }}
            />
          ) : null}
          {windowHook.selectedBarTab === 'HISTORY' ? <MemoizedHistoryTable id={id} /> : null}
          {windowHook.selectedBarTab === 'CHAT' ? <ChatControl /> : null}
          {windowHook.selectedBarTab === 'PROPS' ? <RawProperties id={id} /> : null}
        </ScrollArea>
      </div>
    )
  }, [windowHook.selectedBarTab, id, overlayStyles, windowContentStyle, props])

  return memoizedOutput
}

export default WindowContent
