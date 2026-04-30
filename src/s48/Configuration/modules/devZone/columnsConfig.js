import { columnsConfig as modulesColumns } from '../modules/columnsConfig'
import { columnsConfig as usersColumns } from '../users/columnsConfig'
import { columnsConfig as rolesColumns } from '../roles/columnsConfig'

export const columnsConfig = {
  // Tasks in DevZone
  standard: [
    { col: 'preview' },
    { col: 'objName' },
    { field: 'siloA', headerName: 'Category' },
    { field: 'siloB', headerName: 'Sub Category' },
    { field: 'siloC', headerName: 'Urgency' },
    { field: 'objecttype', headerName: 'Object' },
    { field: 'notes', headerName: 'notes' },
    { col: 'creator' }
  ],
  // Imported presets from other modules
  modulesStandard: modulesColumns?.standard,
  usersStandard: usersColumns?.standard,
  rolesStandard: rolesColumns?.standard,
  workflowStandard: null
}
