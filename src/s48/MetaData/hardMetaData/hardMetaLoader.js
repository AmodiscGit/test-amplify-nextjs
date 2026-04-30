import { metaData as mdUser } from './security/S48.SYS.SECURITY.USERS.USER'
import { metaData as mdRole } from './security/S48.SYS.SECURITY.ROLES.ROLE'
import { metaData as mdMetaData } from './S48.SYS.METADATA'
import { metaData as mdUserTemplate } from './security/S48.SYS.SECURITY.USERS.USERTEMPLATE'
import { metaData as mdModule } from './S48.SYS.MODULE'
import { metaData as mdTicket } from './S48.TICKET'
import { metaData as mdTicketClosed } from './S48.SYS.TICKET.CLOSED'
import { metaData as mdDevTask } from './devtools/S48.SYS.DEV.TASK'

import { metaData as mdWFRoot } from './workflow/S48.SYS.WF.ROOT'
import { metaData as mdWFAction } from './workflow/S48.SYS.WF.ACTION'
import { metaData as mdWFNode } from './workflow/S48.SYS.WF.NODE'
import { metaData as mdWFCreateProcess } from './workflow/S48.SYS.WF.PROCESS.CREATE'
import { metaData as mdWFNotify } from './workflow/S48.SYS.WF.NOTIFY'
import { metaData as mdWFGoto } from './workflow/S48.SYS.WF.GOTO'
import { metaData as mdWFGotoWorkflow } from './workflow/S48.SYS.WF.GOTOWORKFLOW'
import { metaData as mdWFTransform } from './workflow/S48.SYS.WF.PROCESS.TRANSFORM'
import { metaData as mdWFRouter } from './workflow/S48.SYS.WF.ROUTER'
//import { metaData as mdWFPass } from './workflow/S48.SYS.WF.PASS'
import { metaData as mdWFLambda } from './workflow/S48.SYS.WF.PROCESS.LAMBDA'
import { metaData as mdWFTimer } from './workflow/S48.SYS.WF.TIMER'
import { metaData as mdWFSchedule } from './workflow/S48.SYS.WF.SCHEDULE'
import { metaData as mdClipBoard } from './workflow/S48.SYS.WF.CLIPBOARD'
import { metaData as mdWFPass } from './workflow/S48.SYS.WF.PASS'
import { metaData as mdWFRaiseTicket } from './workflow/S48.SYS.WF.RAISETICKET'
import { metaData as mdWFTriggerWf } from './workflow/S48.SYS.WF.TRIGGERWORKFLOW'

import { metaData as mdNavPlan } from './navigation/S48.SYS.NAV.NAVPLAN'
import { metaData as mdNavItem } from './navigation/S48.SYS.NAV.NAVITEM'
import { metaData as mdFormTemplate } from './templates/S48.SYS.FORMTEMPLATE'
import { metaData as mdFormTemplateDraft } from './templates/S48.SYS.FORMTEMPLATE-DRAFT'
import { metaData as mdFormTemplateChunk } from './templates/S48.SYS.FORMTEMPLATECHUNK'
import { metaData as mdFormTemplateChunkDraft } from './templates/S48.SYS.FORMTEMPLATECHUNK-DRAFT'
import { metaData as mdPDFTemplateDraft } from './templates/S48.SYS.PDFTEMPLATE-DRAFT'
import { metaData as mdPDFTemplate } from './templates/S48.SYS.PDFTEMPLATE'

import { metaData as mdBlank } from './BLANK_METADATA'

// Create a map to store the metaData lookups
const metaDataMap = {
  //security
  'S48.SYS.SECURITY.USERS.USER': mdUser,
  'S48.SYS.SECURITY.ROLES.ROLE': mdRole,
  'S48.SYS.SECURITY.USERS.USERTEMPLATE': mdUserTemplate,
  //DEV
  'S48.SYS.DEV.TASK': mdDevTask,
  //CORE
  'S48.SYS.METADATA': mdMetaData,
  'S48.SYS.MODULE': mdModule,
  //TICKETING
  'S48.SYS.TICKET': mdTicket,
  'S48.SYS.TICKET.CLOSED': mdTicketClosed,
  'S48.TICKET': mdTicket,
  //workflow:
  'S48.SYS.WF.ROOT': mdWFRoot,
  'S48.SYS.WF.ACTION': mdWFAction,
  'S48.SYS.WF.PROCESS.CREATE': mdWFCreateProcess,
  'S48.SYS.WF.NODE': mdWFNode,
  'S48.SYS.WF.NOTIFY': mdWFNotify,
  'S48.SYS.WF.GOTO': mdWFGoto,
  'S48.SYS.WF.GOTOWORKFLOW': mdWFGotoWorkflow,
  'S48.SYS.WF.PROCESS.TRANSFORM': mdWFTransform,
  'S48.SYS.WF.TIMER': mdWFTimer,
  'S48.SYS.WF.PASS': mdBlank, //TODO: implement
  'S48.SYS.WF.PROCESS.LAMBDA': mdWFLambda,
  'S48.SYS.WF.ROUTER': mdWFRouter,
  'S48.SYS.WF.CLIPBOARD': mdClipBoard,
  'S48.SYS.WF.PASS': mdWFPass,
  'S48.SYS.WF.RAISETICKET': mdWFRaiseTicket,
  'S48.SYS.WF.TRIGGERWORKFLOW': mdWFTriggerWf,
  'S48.SYS.WF.SCHEDULE': mdWFSchedule,
  //navigation
  'S48.SYS.NAV.NAVPLAN': mdNavPlan,
  'S48.SYS.NAV.NAVPLAN|INACTIVE': mdNavPlan,
  'S48.SYS.NAV.NAVITEM': mdNavItem,
  //templates
  'S48.SYS.FORMTEMPLATE': mdFormTemplate,
  'S48.SYS.FORMTEMPLATE|DRAFT': mdFormTemplateDraft,
  'S48.SYS.FORMTEMPLATECHUNK': mdFormTemplateChunk,
  'S48.SYS.FORMTEMPLATECHUNK|DRAFT': mdFormTemplateChunkDraft,
  'S48.SYS.PDFTEMPLATE': mdPDFTemplate,
  //security
  BLANK: mdBlank
}

export const loadHardMeta = nameSpace => {
  return metaDataMap[nameSpace] || null
}
