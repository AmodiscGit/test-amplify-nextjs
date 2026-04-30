import WorkflowDrawer from '../s48Views/workflow/WorkflowDrawer'
import WorkflowDrawerHeader from '../s48Views/workflow/WorkflowDrawerHeader'
import ItemsTable from '../s48Views/workflow/WorkflowTable'
import ItemMainButtons from '../s48Views/workflow/WorkflowMainButtons'
import SidebarLeft from '../s48Views/workflowTesting/SidebarleftWorkflowSearch'

import { defaultComponents } from '../s48Configs/baseConfigComponents'
//CONTRACT PLANNING

export const components = {
  ...defaultComponents,
  SidebarLeft,
  ItemMainButtons,
  ContentAreaA: ItemsTable,
  Drawer: WorkflowDrawer,
  DrawerHeader: WorkflowDrawerHeader
}
