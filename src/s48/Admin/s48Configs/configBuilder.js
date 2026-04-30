export const buildConfigFromModule = moduleObject => {
  let parsedSubNav = null
  if (moduleObject?.modulesubnav) {
    try {
      parsedSubNav = JSON.parse(moduleObject.modulesubnav)
    } catch (error) {
      console.error(`Could not parse sub nav for module`, moduleObject?.modulenavname)
    }
  }

  let parsedColumnDefinitions = null
  if (moduleObject?.modulecolumns) {
    try {
      parsedColumnDefinitions = JSON.parse(moduleObject.modulecolumns)
    } catch (error) {
      console.error(`Could not parse column defs for module`, moduleObject?.modulenavname)
    }
  }
  let parsedActionDefinitions = null
  if (moduleObject?.moduleactiondefs) {
    try {
      parsedActionDefinitions = JSON.parse(moduleObject.moduleactiondefs)
    } catch (error) {
      console.error(`Could not parse action defs for module`, moduleObject?.modulenavname)
    }
  }

  let conf = null
  if (moduleObject) {
    conf = {
      icon: moduleObject.moduleicon,
      title: moduleObject?.modulenavname ?? moduleObject.objName,
      subNav: parsedSubNav,
      moduleId: moduleObject.obId,
      contentAreaType: moduleObject?.modulecontentareadefault ?? 'loading',
      defaultTableColumns: moduleObject?.moduledefaultcolums,
      columnDefinitions: parsedColumnDefinitions,
      actionDefinitions: parsedActionDefinitions //this is for the main buttons. Its optional... the sub nav item can override them
    }
  } else {
    conf = {
      icon: 'material-symbols:cancel',
      title: 'No Module Configured',
      subNav: null
    }
  }

  return conf
}
