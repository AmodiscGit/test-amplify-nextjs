//import { config as objectsConfigLoader } from './objects/config'
import { config as securityConfigLoader } from './security/config'
// import { config as usersConfigLoader } from './users/config'
// import { config as rolesConfigLoader } from './roles/config'
//import { config as workflowConfigLoader } from './workflow/config'
//import { config as workflowTestConfigLoader } from './workflowtesting/config'
import { config as modulesConfigLoader } from './modules/config'
import { config as templatesConfigLoader } from './formtemplates/config'
import { config as templateChunksConfigLoader } from './formtemplateChunks/config'
import { config as emailChunksConfigLoader } from './emailtemplates/config'
import { config as documentTemplateLoader } from './printTemplates/config'
import { config as listsConfigLoader } from './lists/config'
import { config as navManagerConfigLoader } from './navManager/config'
import { config as metaDataConfigLoader } from './metadata/config'
import { config as invokablesConfigLoader } from './invokables/config'
import { config as devZoneConfigLoader } from './devZone/config'

// Map of module keys to their respective configs
const configLoaders = {
  security: securityConfigLoader,
  //objects: objectsConfigLoader,
  modules: modulesConfigLoader,
  //workflow: workflowConfigLoader,
  //workflowtesting: workflowTestConfigLoader,
  formtemplates: templatesConfigLoader,
  formtemplatechunks: templateChunksConfigLoader,
  emailtemplates: emailChunksConfigLoader,
  lists: listsConfigLoader,
  navmanager: navManagerConfigLoader,
  metadata: metaDataConfigLoader,
  invokables: invokablesConfigLoader,
  pdftemplates: documentTemplateLoader,
  devzone: devZoneConfigLoader
}

export const loadSysConfig = moduleKey => {
  //console.log(`>>> Loading system config for module: ${moduleKey}`)
  const loaderFunc = configLoaders[moduleKey]
  try {
    if (loaderFunc) {
      return loaderFunc() // Call the respective config loader function
    } else {
      console.error(`No configuration found for module: ${moduleKey}`)
      return null
    }
  } catch (error) {
    console.error(
      `Error loading a system config. Ensure that there is a valid confoig in the s48Configs/dynamicSys folder`,
      error.message
    )
    return null
  }
}
