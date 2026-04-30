import { baseConfig } from './baseConfig'
import { subNavConfig } from './subNavConfig'
import { actionConfig } from './actionsConfig'
import { columnsConfig } from './columnsConfig'

export const config = () => {
  const conf = {
    icon: baseConfig.icon,
    title: baseConfig?.navigationName ?? baseConfig?.moduleName ?? 'No module name set',
    stateName: `SYS-${baseConfig.moduleName}`,
    subNav: subNavConfig,
    contentAreaType: baseConfig?.contentAreaType ?? 'loading',
    columnDefinitions: columnsConfig,
    actionDefinitions: actionConfig
  }

  return {
    config: conf,
    components: null //will load default
  }
}
