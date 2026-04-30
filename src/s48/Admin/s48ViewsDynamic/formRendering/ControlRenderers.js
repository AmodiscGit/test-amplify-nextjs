import { cloneDeep } from 'lodash'

import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'

import Tooltip from '@mui/material/Tooltip'
import Icon from 'src/@core/components/icon'
import { focusControl } from './focusManager'
//SECURITY
import UserRoleList from './adminControls/security/UserRoleList'
import RoleUserList from './adminControls/security/UserRoleList'
import AbilitiesEditor from './adminControls/security/RoleAbilitiesEditor'
//LAYOUT
import AccordionControl from './layoutControls/AccordionControl'
import RowControl from './layoutControls/RowControl'
import CardControl from './layoutControls/CardControl'
import BoxControl from './layoutControls/BoxControl'
import ButtonRowControl from './buttons/ButtonRowControl'
import ButtonDynamic from './buttons/ButtonDynamic'
import AlertControl from './layoutControls/AlertControl'
import PathControl from './layoutControls/PathControl'
import TabControl from './layoutControls/TabControl'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import ColumnsControl from './layoutControls/ColumnsControl'
import ListGridControl from './lists/ListGridControl'
import HTMLFrameControl from './inputControls/HTMLFrameControl'
import withLayoutDropZones from './layoutControls/withLayoutDropZones'
import inputBase from './hocs/InputHOC'
//INPUT
import TextInputControl from './inputControls/TextInputControl'
import EmailInputControl from './inputControls/EmailInputControl'
import NumberInputControl from './inputControls/NumberInputControl'
import TimeZoneControl from './inputControls/TimeZoneControl'
import TimeZoneSelectControl from './inputControls/TimeZoneSelectControl'
import LookupInputControl from './inputControls/LookupInputControl'
import CheckboxInputControl from './inputControls/CheckboxInputControl'
import CustomTemplateControl from './inputControls/CustomControl'
import CustomRemoteControl from './inputControls/CustomRemoteControl'
import ObjReferenceControl from './inputControls/ObjReferenceControl'
import ObjLookupInputControl from './inputControls/ObjLookupInputControl'
import ObjReferenceEditableControl from './inputControls/ObjReferenceEditableControl'
import ObjectLookupAdvancedControl from './inputControls/ObjectLookupAdvancedControl'
import DatePickerInputControl from './inputControls/DatePickerInputControl'
import RangeWeeksControl from './inputControls/RangeWeeksControl'
// import SubRepeaterControl from './layoutControls/SubRepeaterControl'
// import CalculationControl from './inputControls/CalculationControl'
// import CalcControl from './inputControls/CalcControl'
import CalculationSimpleControl from './inputControls/CalculationSimpleControl'
// import CalcText from './inputControls/CalcText'
import JSONInput from './inputControls/JSONInput2'
// import JSONListControlBase from './adminControls/JSONListControls/JSONListControlBase'
// import HTMLInput from './inputControls/HTMLInput'
import FileManager from './fileManager/FileManagerInput'
import FileImagesManager from './fileManager/FileImagesManager'
import ColorPickerControl from './inputControls/ColorPickerControl'
import RichEditControl from './inputControls/RichEditControl'

//TICKETS
import TicketHeader from './ticketing/TicketHeader'
//
import LocalDateDisplay from './inputControls/LocalDateDisplay'
import URLDisplay from './inputControls/URLDisplay'

import WorkflowGoDiagram from '../../s48ViewsSystem/workflowEditor/WorkflowGoDiagram'
import TemplateDesigner from './adminControls/templateEditControls/TemplateDesigner'

import LinkControl from './adminControls/Linker/LinkControl'
import LinkerControl from './adminControls/Linker/LinkerControl'

// import AbilitiesEditor from './adminControls/AbilitiesControl'
// import NotesControl from './adminControls/NotesControl

//DEPRICATED
// import ChildTableControl from './adminControls/ChildTableControl' //USE ListGridControl

// Wrap layout controls with drag-handle/drop-zone HOC for dev UX
const CardWithLayoutUX = withLayoutDropZones(CardControl)
const BoxWithLayoutUX = withLayoutDropZones(BoxControl)
const AccordionWithLayoutUX = withLayoutDropZones(AccordionControl)
const TabsWithLayoutUX = withLayoutDropZones(TabControl)
const RowWithLayoutUX = withLayoutDropZones(RowControl)
const AlertWithLayoutUX = withLayoutDropZones(AlertControl)
const PathWithLayoutUX = withLayoutDropZones(PathControl)

export const controlRenderers = {
  USERROLELIST: props => wrapWithGridAndTooltip(UserRoleList, props), //list roles for user
  ROLEUSERLIST: props => wrapWithGridAndTooltip(RoleUserList, props), //lists users for roles
  ABILITIESEDITOR: props => wrapWithGridAndTooltip(AbilitiesEditor, props), //lists users for roles
  DEFAULT: props => wrapWithGridAndTooltip(TextInputControl, props),
  ROW: props => (
    <Grid item xs={12}>
      <RowWithLayoutUX {...props} />
    </Grid>
  ),
  // ButtonRow should behave as a hybrid: input side zones + layout side zones
  BUTTONROW: props => (
    <Grid item xs={12}>
      {withLayoutDropZones(inputBase(ButtonRowControl))({ ...props })}
    </Grid>
  ),
  BUTTON: props => <ButtonDynamic {...props} />,
  CARD: props => wrapWithGridAndTooltip(CardWithLayoutUX, props),
  BOX: props => wrapWithGridAndTooltip(BoxWithLayoutUX, props),

  //LAYOOUT
  ACCORDION: props => (
    <Grid item xs={12}>
      <AccordionWithLayoutUX {...props} />
    </Grid>
  ),
  ALERT: props => wrapWithGridAndTooltip(AlertWithLayoutUX, props),
  PATH: props => wrapWithGridAndTooltip(PathWithLayoutUX, props),
  // TABS: props => (
  //   <Grid item xs={props.prop?.colsize ?? 12} style={{ marginTop: '5px' }}>
  //     <TabControl {...props} />
  //   </Grid>
  // ),
  TABS: props => wrapWithGridAndTooltip(TabsWithLayoutUX, { ...props }),
  DIVIDER: props => (
    <Grid item xs={props.prop?.colsize ?? 12} sx={{ marginTop: '15px' }}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span style={{ marginRight: 8 }}>{props.prop.label}</span>
        <Divider textAlign='left' key={`divider-${props.prop.key}`} style={{ flexGrow: 1 }} />
      </div>
    </Grid>
  ),
  TYPO: props => (
    <Grid item xs={props.prop?.colsize ?? 12}>
      <Typography variant='body2' key={`typo-${props.prop.key}`} textAlign='left'>
        {props.prop?.label}
      </Typography>
    </Grid>
  ),
  SPACE: props => <Grid item xs={props.prop?.colsize ?? 12} />,
  SPACER: props => <Grid item xs={props.prop?.colsize ?? 12} />,
  //INPUTS
  STR: props => wrapWithGridAndTooltip(TextInputControl, props),
  TXT: props => wrapWithGridAndTooltip(TextInputControl, props),
  EMAIL: props => wrapWithGridAndTooltip(EmailInputControl, props),
  NUM: props => wrapWithGridAndTooltip(NumberInputControl, props),
  LOOKUP: props => wrapWithGridAndTooltip(LookupInputControl, props),
  TIMEZONEDISPLAY: props => wrapWithGridAndTooltip(TimeZoneControl, props),
  TIMEZONESELECT: props => wrapWithGridAndTooltip(TimeZoneSelectControl, props),
  BOOL: props => wrapWithGridAndTooltip(CheckboxInputControl, props),
  LINKLIST: props => wrapWithGridAndTooltip(LinkControl, props),
  LINKS: props => wrapWithGridAndTooltip(LinkerControl, props),
  OBJREF: props => wrapWithGridAndTooltip(ObjReferenceControl, props),
  OBJLOOKUP: props => wrapWithGridAndTooltip(ObjLookupInputControl, props),
  OBJLOOKUPADV: props => wrapWithGridAndTooltip(ObjectLookupAdvancedControl, props),
  OBJLOOKUPEDIT: props => wrapWithGridAndTooltip(ObjReferenceEditableControl, props),
  DATEPICK: props => wrapWithGridAndTooltip(DatePickerInputControl, props),
  DATEDISP: props => wrapWithGridAndTooltip(LocalDateDisplay, props),
  RANGEWEEKS: props => wrapWithGridAndTooltip(RangeWeeksControl, props),
  URLDISP: props => wrapWithGridAndTooltip(URLDisplay, props),
  CALCSIMPLE: props => wrapWithGridAndTooltip(CalculationSimpleControl, props),
  COLORPICKER: props => wrapWithGridAndTooltip(ColorPickerControl, props),
  JSON: props => wrapWithGridAndTooltip(JSONInput, props),
  RICH: props => wrapWithGridAndTooltip(RichEditControl, props),
  RICHTEXT: props => wrapWithGridAndTooltip(RichEditControl, props),

  // ListGrid behaves like both a layout (purple handle + side zones) and an input (input drop zones)
  LISTGRID: props => wrapWithGridAndTooltip(withLayoutDropZones(inputBase(ListGridControl)), props),
  //LISTGRID: props => wrapWithGridAndTooltip(JSONListControlBase, props),
  CHILDLIST: props => wrapWithGridAndTooltip(ChildTableControl, props),

  HTMLFRAME: props => wrapWithGridAndTooltip(HTMLFrameControl, props),

  FILE: props => (
    <Grid item xs={props.prop?.colsize ?? 12}>
      <FileManager {...props} />
    </Grid>
  ),
  FILES: props => (
    <Grid item xs={props.prop?.colsize ?? 12}>
      <FileManager {...props} />
    </Grid>
  ),
  IMAGES: props => (
    <Grid item xs={props.prop?.colsize ?? 12}>
      <FileImagesManager {...props} />
    </Grid>
  ),
  //DISPLAY CONTROLS

  CALC: props => {
    const newProps = parseCalcProps(props)
    return null // wrapWithGridAndTooltip(CalcControl, newProps)
  },
  // CALCTEXT: props => {
  //   const newProps = parseCalcProps(props)
  //   return wrapWithGridAndTooltip(CalcText, newProps)
  // },
  CUSTOM: props => wrapWithGridAndTooltip(CustomTemplateControl, props),
  CUSTOMREMOTE: props => wrapWithGridAndTooltip(CustomRemoteControl, props),
  SUBREP: props => (
    <Grid item xs={props.prop?.colsize ?? 12} style={{ marginTop: '5px' }}>
      {/* <SubRepeaterControl {...props} /> */}
    </Grid>
  ),
  WORKFLOWGO: props => (
    <Grid item xs={props.prop?.colsize ?? 12} style={{ marginTop: '5px', height: '100%' }}>
      <WorkflowGoDiagram {...props} />
    </Grid>
  ),
  TEMPLATEDESIGNER: props => (
    <Grid item xs={props.prop?.colsize ?? 12} style={{ marginTop: '5px' }}>
      <TemplateDesigner {...props} />
    </Grid>
  ),
  TICKETHEADER: props => (
    <Grid item xs={props.prop?.colsize ?? 12}>
      <TicketHeader {...props} />
    </Grid>
  )
  // ADMIN_ABILS: props => (
  //   <Grid item xs={props.prop?.colsize ?? 12} style={{ marginTop: '15px' }}>
  //     <AbilitiesEditor {...props} />
  //   </Grid>
  // ),

  //
  //
  // COLUMNS: props => (
  //   <Grid item xs={12} style={{ marginTop: '0px' }}>
  //     <Grid container>
  //       <ColumnsControl {...props} />
  //     </Grid>
  //   </Grid>
  // ),
  //

  // HTML: props => (
  //   <Grid item xs={props.prop?.colsize ?? 12}>
  //     <HTMLInput {...props} />
  //   </Grid>
  // ),

  //
  // NOTES: props => (
  //   <Grid item xs={props.prop?.colsize ?? 12}>
  //     <NotesControl {...props} />
  //   </Grid>
  // ),
}

const wrapWithGridAndTooltip = (Component, props) => {
  const { prop } = props
  const mTop = '0px'
  const mBot = '0px'
  const isHidden = prop?.hidden?.value ?? prop?.hidden === true ?? prop?.visible

  // 🔍 RENDER DEBUG: Log every render of grid wrapper
  //console.log(`🔄 GridWrapper RENDER: ${prop?.key} (${prop?.type})`)

  // Sticky logic
  // If prop.sticky is true, make position sticky and set top to 0 or absoluteTop if provided
  const isSticky = prop?.sticky === true
  const absoluteTop = prop?.absoluteTop

  const gridItem = (
    <Grid
      item
      xs={prop?.colsize ?? 12}
      data-control-key={prop?.key}
      data-ob-id={props?.formObject?.obId}
      data-win-id={props?.winId}
      style={{
        //important to use style not sx here

        display: isHidden ? 'none' : '',
        position: isSticky || absoluteTop !== undefined ? 'sticky' : undefined,
        top: absoluteTop !== undefined ? absoluteTop : isSticky ? 0 : undefined,
        zIndex: isSticky || absoluteTop !== undefined ? 3 : undefined, // ensure it's above others
        // allow absolute overlay button
        overflow: 'visible'
      }}
    >
      <Component {...props} />
      {/* focusOnClick handled inside InputHOC as a standard action icon; removing floating target icon here */}
    </Grid>
  )

  return prop?.tooltip ? (
    <Tooltip title={prop.tooltip} arrow>
      {gridItem}
    </Tooltip>
  ) : (
    gridItem
  )
}

const parseCalcProps = props => {
  try {
    if (props.prop.type.startsWith('CALC')) {
      let logic = props.prop?.calc?.logic
      if (logic.includes('[SUM]')) {
        const newProps = cloneDeep(props)
        const regex = /formData\.subObs\.(.*?)\.\[SUM\]\.(.*?)(?=")/g

        let matches
        while ((matches = regex.exec(logic)) !== null) {
          const data = newProps.formObject.subObs[matches[1]]
          if (data) {
            const valuesArray = Object.values(data).map(item => item[matches[2]])
            const sum = valuesArray.reduce((acc, val) => acc + (parseFloat(val) || 0), 0)
            logic = logic.replace(`"formData.subObs.${matches[1]}.[SUM].${matches[2]}"`, sum)
          }
        }
        newProps.prop.calc.logic = logic
        return newProps
      }
    }
  } catch (error) {
    console.error('Error processing CALC sum', error.message)
  }
  return props
}
