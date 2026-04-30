//THIS IS FOR DENTSU
import SidebarLeftFileStore from 'src/s48/Admin/s48Views/filestore/SidebarleftFileStore'
import FileStoreContentArea from 'src/s48/Admin/s48Views/filestore/FileStoreContentArea'


import { defaultComponents } from 'src/s48/Admin/s48Configs/baseConfigComponents'
import { customTableColumns } from './customTableColumns'
import FilesTable from 'src/s48/Admin/s48Views/filestore/FileStoreContentArea'

export const components = {
  ...defaultComponents,
  SidebarLeft: SidebarLeftFileStore,
  // ItemMainButtons,
  // ContentAreaTabs: ContentAreaTabs,
  ContentAreaA: FilesTable,
  // Drawer: WorkflowDrawer,
  // DrawerHeader: DrawerHeader,
  // CustomTableColumns: customTableColumns
}


