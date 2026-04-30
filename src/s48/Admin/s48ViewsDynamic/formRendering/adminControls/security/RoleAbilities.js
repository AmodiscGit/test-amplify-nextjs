import { useEffect, useState } from 'react'
import { Grid, Box } from '@mui/material'
import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'
import TabContext from '@mui/lab/TabContext'
import { useObject } from 'src/s48/Admin/s48Hooks/appHooks'

const RoleAbilities = props => {
  const { roleId, allowDelete } = props
  const [selectedTab, setSelectedTab] = useState('ALL')

  if (!roleId || roleId === '' || roleId === undefined) {
    return <div>No role selected</div>
  }

  const role = useObject(roleId)
  const [abilities, setAbilities] = useState(null)
  const [abilitiesFiltered, setAbilitiesFiltered] = useState(null)

  useEffect(() => {
    if (role) {
      const roleAbilities = role.props.filter(prop => prop.key.indexOf('ABIL:') === 0)

      const mappedAbilities = roleAbilities.map(abil => {
        const [_, action, subject] = abil.key.split(':')
        const [level, description] = abil.value.split('::')

        const type = /^[A-Za-z0-9]+(\.[A-Za-z0-9]+)*(>>[A-Za-z0-9]+(\.[A-Za-z0-9]+)*)?$/.test(subject)
          ? 'object'
          : 'action'
        return { action, subject, level, description, type }
      })

      const orderedActions = ['use', 'read', 'update', 'create', 'delete']
      const orderedAbilities = orderedActions.flatMap(action => mappedAbilities.filter(abil => abil.action === action))

      setAbilities(orderedAbilities)
      setAbilitiesFiltered(orderedAbilities)
    }
  }, [role])

  // useEffect(() => {
  //   console.log('Role Abilities:', abilities)
  // }, [abilities])

  const handleTabChange = (event, newValue) => {
    setSelectedTab(newValue)
    // if (newValue === 'ALL') {
    //   setRoleIds(formObject?.roles || [])
    // } else if (newValue === 'USE') {
    //   setRoleIds(formObject?.roles.filter(roleId => rolesList[roleId]?.props?.use === true) || [])
    // }
  }

  const AbilityLineItem = abil => {
    return (
      <Grid container sx={{ marginBottom: '5px' }}>
        <Grid item xs={2}>
          {abil.action}
        </Grid>
        <Grid item xs={5}>
          {abil.subject}
        </Grid>
        <Grid item xs={5}>
          {abil.description}
        </Grid>
      </Grid>
    )
  }

  if (!abilities) return <p>Loading abilities</p>

  if (abilities.length === 0) {
    return <p>No abilities assigned to this role.</p>
  }

  return (
    <Box sx={{ width: '100%', marginLeft: '10px' }}>
      <TabContext value={selectedTab}>
        <TabList onChange={handleTabChange}>
          <Tab value='ALL' label='All' />
          <Tab value='USE' label='Use' />
          <Tab value='READ' label='Read' />
          <Tab value='UPDATE' label='Update' />
          <Tab value='CREATE' label='Create' />
          <Tab value='DELETE' label='Delete' />
        </TabList>
      </TabContext>
      <Box sx={{ width: '100%', marginTop: '10px' }}>
        {abilitiesFiltered.map((abil, index) => (
          <AbilityLineItem key={index} {...abil} />
        ))}
      </Box>
    </Box>
  )
}

export default RoleAbilities
