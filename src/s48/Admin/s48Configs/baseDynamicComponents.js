import { defaultWorkflowComponents } from 'src/s48/Admin/s48Configs/baseWorkflowConfigComponents'
import BaseLayout from 'src/s48/Admin/s48ViewsDynamic/BaseLayout'
//import DrawerLoader from 'src/s48/Admin/s48ViewsDynamic/drawerControls/DrawerLoader'
import SidebarLeft from 'src/s48/Admin/s48ViewsDynamic/subNavControls/SideBarLeftDynamicModule'
import ContentAreaLoader from 'src/s48/Admin/s48ViewsDynamic/ContentAreaLoader'
import ButtonLoader from 'src/s48/Admin/s48ViewsDynamic/buttonControls/mainButtons/ButtonLoader'
//import ItemForm from 'src/s48/Admin/s48ViewsDynamic/drawerControls/FormBase'

export const components = {
  ...defaultWorkflowComponents,
  Items: BaseLayout,
  SidebarLeft,
  ContentAreaA: ContentAreaLoader,
  //Drawer: DrawerLoader,
  //ItemForm: ItemForm,
  ItemMainButtons: ButtonLoader
}
