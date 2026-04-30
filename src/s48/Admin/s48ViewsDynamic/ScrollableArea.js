import PerfectScrollbar from 'react-perfect-scrollbar'
import 'react-perfect-scrollbar/dist/css/styles.css'

const scrollableStyle = {
  position: 'relative',
  height: '100%',
  width: '100%',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  minHeight: 0
}

export const ScrollArea = props => {
  const { children, style } = props
  return (
    <div style={{ ...scrollableStyle, ...style }}>
      <div style={{ flex: '1 1 auto', minHeight: 0 }}>
        <PerfectScrollbar options={{ wheelPropagation: false, suppressScrollX: true }}>{children}</PerfectScrollbar>
      </div>
    </div>
  )
}

export default ScrollArea
