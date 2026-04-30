import { defaultWorkflowComponents } from 'src/s48/Admin/s48Configs/baseWorkflowConfigComponents'
import BaseContentLayout from 'src/s48/Admin/s48ViewsDynamic/BaseContentLayout'
import SidebarLeft from 'src/s48/Admin/s48ViewsDynamic/subNavControls/SideBarLeftDynamicModule'
import ContentAreaLoader from 'src/s48/Admin/s48ViewsDynamic/ContentAreaLoader'
import ContentAreaPath from 'src/s48/Admin/s48ViewsDynamic/pathControls/ContentAreaPath'
import ButtonLoader from 'src/s48/Admin/s48ViewsDynamic/buttonControls/mainButtons/ButtonLoader'
//import ItemForm from 'src/s48/Admin/s48ViewsDynamic/drawerControls/FormBase'
//import ItemFormButtons from 'src/s48/Admin/s48ViewsDynamic/buttonControls/drawerButtons/ObjectButtonLoader'

export const components = {
  ...defaultWorkflowComponents,
  Items: BaseContentLayout,
  SidebarLeft,
  ContentAreaA: ContentAreaLoader,
  ContentAreaB: null,
  ContentAreaC: null,
  ContentAreaPath: ContentAreaPath,
  ItemMainButtons: ButtonLoader
  //Drawer: DrawerLoader,
  //DrawerHeader,

  //ItemForm: ItemForm,
  //ItemFormButtons: ItemFormButtons
}
