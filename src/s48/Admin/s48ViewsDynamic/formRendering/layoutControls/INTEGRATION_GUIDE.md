# Layout Control Drop Zone System - Integration Guide

## ✅ Implementation Status

The layout control drop zone system has been successfully implemented with the following components:

### 🔧 Core Components

- ✅ **LayoutDropZones.js** - Purple-themed drop zone component
- ✅ **withLayoutDropZones.js** - HOC for adding drop zone functionality
- ✅ **BetweenControlsDropZone.js** - Drop zones between layout controls

### 🎨 Updated Layout Controls

All layout controls wrapped with `withLayoutDropZones` HOC:

- ✅ CardControl
- ✅ BoxControl
- ✅ AccordionControl
- ✅ RowControl
- ✅ TabControl
- ✅ ColumnsControl

### 🗄️ Redux Store Integration

- ✅ Added `INSERT_LAYOUT_CONTROL_BETWEEN` handler
- ✅ Added `MOVE_LAYOUT_CONTROL_BETWEEN` handler
- ✅ Added `INSERT_LAYOUT_CONTROL` handler
- ✅ Added `MOVE_LAYOUT_CONTROL` handler

### 🛠️ Utility Functions

- ✅ **controlsWithDropZones.js** - Helper utilities for integration
- ✅ **FormContainerWithLayoutDropZones.js** - Example container implementation
- ✅ **LayoutDropZoneDemo.js** - Interactive demo component

## 🚀 How to Use

### 1. Individual Layout Controls

Layout controls automatically have drop zones when wrapped with the HOC:

```jsx
import withLayoutDropZones from './withLayoutDropZones'

const MyLayoutControl = ({ prop, ...props }) => {
  return <Card>{/* Your layout control content */}</Card>
}

export default withLayoutDropZones(MyLayoutControl)
```

### 2. Container with Between-Control Drop Zones

Use the utility function to add drop zones between sibling layout controls:

```jsx
import { renderLayoutControlsWithDropZones } from './utils/controlsWithDropZones'
import ControlRenderer from '../ControlRenderer'

const FormContainer = props => {
  const { formObject } = props
  const controls = formObject?.controls || []

  return <Box>{renderLayoutControlsWithDropZones(controls, props, ControlRenderer)}</Box>
}
```

### 3. Manual Integration

For custom implementations:

```jsx
import BetweenControlsDropZone from './BetweenControlsDropZone'

const CustomContainer = ({ controls, ...props }) => {
  return (
    <div>
      {controls.map((control, index) => (
        <React.Fragment key={control.key}>
          {/* Drop zone before first layout control */}
          {index === 0 && isLayoutControl(control.type) && (
            <BetweenControlsDropZone
              beforeControlKey={null}
              afterControlKey={control.key}
              formObject={props.formObject}
              devMode={props.devMode}
            />
          )}

          <ControlRenderer prop={control} {...props} />

          {/* Drop zone after each layout control */}
          {isLayoutControl(control.type) && (
            <BetweenControlsDropZone
              beforeControlKey={control.key}
              afterControlKey={controls[index + 1]?.key || null}
              formObject={props.formObject}
              devMode={props.devMode}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  )
}
```

## 🎨 Visual Design

### Color Scheme

- **Layout Control Drop Zones**: Purple theme `rgba(138, 43, 226, ...)`
- **Regular Input Drop Zones**: Blue/green theme (existing)

### Drop Zone Types

- **Around Control**: Top and bottom drop zones on individual controls
- **Between Controls**: Drop zones between sibling layout controls
- **Position-based**: Different styles for different positions

### Behavior

- Drop zones only appear in developer mode (`devMode={true}`)
- Only visible during layout control drag operations
- Global drag listeners detect layout vs input control drags
- Smooth transitions and hover effects

## 📋 Redux Actions

The metadata store handles these new action types:

```javascript
// Insert new layout control between two existing controls
{
  type: 'INSERT_LAYOUT_CONTROL_BETWEEN',
  beforeControl: 'control1',
  afterControl: 'control2',
  controlType: 'CARD',
  label: 'New Card'
}

// Move existing layout control between two controls
{
  type: 'MOVE_LAYOUT_CONTROL_BETWEEN',
  beforeControl: 'control1',
  afterControl: 'control2',
  subject: 'draggedControlKey'
}

// Insert new layout control around existing control
{
  type: 'INSERT_LAYOUT_CONTROL',
  target: 'targetControl',
  position: 'before|after',
  controlType: 'CARD',
  label: 'New Card'
}

// Move existing layout control around existing control
{
  type: 'MOVE_LAYOUT_CONTROL',
  target: 'targetControl',
  subject: 'draggedControlKey',
  position: 'before|after'
}
```

## 🧪 Testing

### Demo Component

Use the `LayoutDropZoneDemo` component to test the system:

```jsx
import LayoutDropZoneDemo from './examples/LayoutDropZoneDemo'

// Render the demo to see the drop zones in action
;<LayoutDropZoneDemo />
```

### Test Scenarios

1. **Layout Control Dragging**: Drag Cards, Boxes, Accordions between each other
2. **Developer Mode Toggle**: Toggle devMode to show/hide drop zones
3. **Mixed Control Types**: Test with both layout and input controls
4. **Nested Structures**: Test drop zones within nested layout controls

## 🔧 Configuration

### Layout Control Types

The system recognizes these as layout controls:

- `CARD`
- `BOX`
- `ACCORDION`
- `TAB`
- `ROW`
- `COLUMNS`

### Customization

- **Colors**: Modify `LayoutDropZones.js` for different color schemes
- **Detection Logic**: Update `isLayoutControlDrag()` in `withLayoutDropZones.js`
- **Drop Zone Styles**: Customize styles in `getDropZoneStyle()` function

## 🚀 Next Steps

1. **Integrate into Main Form Renderer**: Replace existing control rendering with the new utility functions
2. **Add Visual Indicators**: Consider adding icons or labels to drop zones
3. **Keyboard Support**: Add keyboard navigation for accessibility
4. **Animation**: Add smooth animations for control reordering
5. **Validation**: Add validation to prevent invalid drop operations

## 📝 File Structure

```
layoutControls/
├── components/
│   └── LayoutDropZones.js           # Purple drop zone component
├── utils/
│   └── controlsWithDropZones.js     # Helper utilities
├── examples/
│   ├── FormContainerWithLayoutDropZones.js  # Example container
│   └── LayoutDropZoneDemo.js        # Interactive demo
├── withLayoutDropZones.js           # HOC for layout controls
├── BetweenControlsDropZone.js       # Between-control drop zones
└── README-LayoutDropZones.md        # Documentation
```

The system is now ready for production use! 🎉
