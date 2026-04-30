// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import LinearProgress from '@mui/material/LinearProgress'

// ** Custom Components Imports
import OptionsMenu from 'src/@core/components/option-menu'

const data = [
  {
    progress: 98,
    title: 'Yorkshire West',
    subtitle: '23hrs ago',
    progressColor: 'error'
  },
  {
    progress: 85,
    title: 'West Scotland',
    subtitle: '21hrs ago',
    progressColor: 'warning'
  },
  {
    progress: 64,
    title: 'Southern',
    subtitle: '15hrs ago',
    progressColor: 'success'
  },
  {
    progress: 40,
    title: 'North Thames',
    subtitle: '14hrs ago',
    progressColor: 'primary'
  },
  {
    progress: 17,
    title: 'Northampton',
    subtitle: '23hrs ago',
    progressColor: 'primary'
  },
  {
    progress: 3,
    title: 'North East',
    progressColor: 'primary',
    subtitle: '23hrs ago',
    imgSrc: '/images/logos/sketch.png'
  }
]

const WorkflowTasksInNode = () => {
  return (
    <Card>
      <CardHeader
        title='Tasks in node'
        subheader='6 Tasks in this node'
        subheaderTypographyProps={{ sx: { mt: '0 !important' } }}
        action={
          <OptionsMenu
            options={['Refresh', 'Update', 'Share']}
            iconButtonProps={{ size: 'small', sx: { color: 'text.disabled' } }}
          />
        }
      />
      <CardContent>
        {data.map((item, index) => {
          return (
            <Box
              key={index}
              sx={{
                display: 'flex',
                alignItems: 'center',
                mb: index !== data.length - 1 ? 4 : undefined
              }}
            >
              <Box
                sx={{
                  ml: 4,
                  rowGap: 1,
                  columnGap: 4,
                  width: '100%',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                  <Typography sx={{ fontWeight: 500 }}>{item.title}</Typography>
                  <Typography variant='body2' sx={{ color: 'text.disabled' }}>
                    {item.subtitle}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <LinearProgress
                    value={item.progress}
                    variant='determinate'
                    color={item.progressColor}
                    sx={{ mr: 4, height: 8, width: 80 }}
                  />
                  <Typography sx={{ color: 'text.disabled' }}>{`${item.progress}%`}</Typography>
                </Box>
              </Box>
            </Box>
          )
        })}
      </CardContent>
    </Card>
  )
}

export default WorkflowTasksInNode
