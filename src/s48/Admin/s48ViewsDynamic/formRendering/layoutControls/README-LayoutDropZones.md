# Layout Drop Zones System

This system provides specialized drop zones for layout controls (Cards, Boxes, Accordions, Tabs, Rows, Columns) with purple/violet color scheme to distinguish them from regular input control drop zones.

## Components

### 1. LayoutDropZones Component

- Location: `./components/LayoutDropZones.js`
- Purple-themed drop zones with different styles for different positions
- Supports positions: 'around', 'between', 'top', 'bottom'
- Uses purple color scheme: `rgba(138, 43, 226, ...)`

### 2. withLayoutDropZones HOC

- Location: `./withLayoutDropZones.js`
- Higher-Order Component that wraps layout controls
- Adds global drag listeners and drop zone functionality
- Detects layout control drags vs regular input control drags
- Handles both new control drops and layout control moves

### 3. BetweenControlsDropZone Component

- Location: `./BetweenControlsDropZone.js`
- Renders drop zones between layout controls in a container
- Only shows during layout control drag operations
- Handles insertion of new layout controls and reordering

## Updated Layout Controls

All layout controls have been wrapped with the `withLayoutDropZones` HOC:

- ✅ CardControl
- ✅ BoxControl
- ✅ AccordionControl
- ✅ RowControl
- ✅ TabControl
- ✅ ColumnsControl

## Usage Examples

### 1. Layout Control with Drop Zones

```jsx
// Layout controls automatically get drop zones when wrapped with withLayoutDropZones
import withLayoutDropZones from './withLayoutDropZones'

const MyLayoutControl = ({ prop, formObject, ...props }) => {
  return (
    <Card>
      {/* Your layout control content */}
      {prop.controls?.map((control, index) => (
        <ControlRenderer key={control.key} prop={control} {...props} />
      ))}
    </Card>
  )
}

export default withLayoutDropZones(MyLayoutControl)
```

### 2. Container with Between-Control Drop Zones

```jsx
// In a parent container that renders multiple layout controls
import BetweenControlsDropZone from './BetweenControlsDropZone'

const FormContainer = ({ formObject, controls, ...props }) => {
  return (
    <div>
      {controls.map((control, index) => (
        <React.Fragment key={control.key}>
          {/* Drop zone before first control */}
          {index === 0 && (
            <BetweenControlsDropZone
              beforeControlKey={null}
              afterControlKey={control.key}
              formObject={formObject}
              devMode={props.devMode}
            />
          )}

          {/* Render the layout control */}
          <ControlRenderer prop={control} {...props} />

          {/* Drop zone after each control */}
          <BetweenControlsDropZone
            beforeControlKey={control.key}
            afterControlKey={controls[index + 1]?.key || null}
            formObject={formObject}
            devMode={props.devMode}
          />
        </React.Fragment>
      ))}
    </div>
  )
}
```

## Drop Zone Behavior

### Layout Control Drop Detection

The system detects layout control drags by checking:

1. `dataTransfer` contains JSON with `type: 'DRAGGABLE_CONTROL'`
2. `controlType` is one of: 'CARD', 'BOX', 'ACCORDION', 'TAB', 'ROW', 'COLUMNS'
3. Or `type: 'LAYOUT_CONTROL'` for internal moves

### Visual Styling

- **Purple Theme**: `rgba(138, 43, 226, ...)` for layout controls
- **Position-based**: Different opacity and border styles for different positions
- **Dashed Borders**: For "between" position drop zones
- **Hover Effects**: Increased opacity and border thickness on drag over

### Redux Actions

The system dispatches `modifyMetaData` actions with these modification types:

- `INSERT_LAYOUT_CONTROL_AROUND` - Insert around existing control
- `INSERT_LAYOUT_CONTROL_BETWEEN` - Insert between two controls
- `MOVE_LAYOUT_CONTROL_AROUND` - Move around existing control
- `MOVE_LAYOUT_CONTROL_BETWEEN` - Move between two controls

## Integration Notes

1. **Global Drag Listeners**: The HOC adds document-level drag listeners to detect when layout controls are being dragged
2. **Dev Mode Only**: Drop zones only appear when `devMode={true}`
3. **Color Differentiation**: Purple theme distinguishes from regular input control drop zones (blue/green)
4. **Automatic Cleanup**: Event listeners are properly cleaned up on component unmount

## Metadata Actions Required

The `metaData.js` store needs to handle these new action types:

- `INSERT_LAYOUT_CONTROL_BETWEEN`
- `MOVE_LAYOUT_CONTROL_BETWEEN`

These should work similar to existing metadata modification actions but handle layout control positioning specifically.
