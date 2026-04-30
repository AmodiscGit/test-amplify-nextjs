import { useState, useEffect } from 'react'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { timeDifferenceAsDays, timeDifferenceAsString, getTimeDifferenceObject } from 'src/s48/Core/s48Utilities/timeUtils'

const getLocalDate = (isoDate) => {
  if (!isoDate) { return 'NA' }
  try {
    const localDate = new Date(isoDate);
    const localDateTimeWithoutSeconds = `${localDate.getFullYear()}-${String(localDate.getMonth() + 1).padStart(2, '0')}-${String(localDate.getDate()).padStart(2, '0')} ${String(localDate.getHours()).padStart(2, '0')}:${String(localDate.getMinutes()).padStart(2, '0')}`;
    if (localDateTimeWithoutSeconds.indexOf('NaN') > -1) {
      return 'NA'
    }
    return localDateTimeWithoutSeconds
  } catch (error) {
    return 'NA'
  }
}

const TimeDifferenceTypography = ({ updatedAt }) => {
  const updateTimeDifference = () => timeDifferenceAsString(updatedAt, 2);

  const [timeDiffStr, setTimeDiffStr] = useState(updateTimeDifference);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setTimeDiffStr(updateTimeDifference());
    }, 60000); // Update every 60,000 milliseconds (1 minute)

    return () => clearInterval(intervalId); // Cleanup interval on component unmount
  }, [updatedAt]); // Dependency array ensures this effect runs any time `updatedAt` changes

  return (
    <Typography noWrap variant='caption'>
      updated: {timeDiffStr}
    </Typography>
  );
};

export const customTableColumns = {
  fullTitle: {
    flex: 1.25,
    minWidth: 100,
    field: 'fulltitle',
    headerName: 'Task',
    renderCell: ({ row }) => {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Grid>
            <Grid item xs={12}>
              <Typography noWrap sx={{ color: 'text.secondary', textTransform: 'capitalize' }}>
                {row.fulltitle}
              </Typography>
            </Grid>
            <Grid item xs={12}>
              {row.wftaskname}
            </Grid>
          </Grid>
        </Box>
      )
    }
  },
  stage:
  {
    flex: 0.5,
    minWidth: 100,
    field: 'wftaskname',
    headerName: 'Stage',
    renderCell: ({ row }) => {
      const daysToDeadline = timeDifferenceAsDays(row?.deadline)
      const minDaysToDeadline = row?.nodettdl


      const styling = {
        color: (minDaysToDeadline > daysToDeadline || row?.siloC === "URGENT") ? 'red' : minDaysToDeadline > (daysToDeadline - 1) ? 'orange' : 'text.secondary',
        fontWeight: minDaysToDeadline > daysToDeadline ? 'bold' : 'normal',
      }

      return (
        <>
          {row?.siloC !== "URGENT" ? (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Grid>
                <Grid item xs={12}>
                  <Typography noWrap sx={styling}>
                    {row.wftaskname}
                  </Typography>
                </Grid>
                <Grid item xs={12}>
                  <Tooltip title={`updated by: ${row?.editor}`} placement='left'>
                    <TimeDifferenceTypography updatedAt={row.updatedAt} />
                  </Tooltip>
                </Grid>
              </Grid>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Grid>
                <Grid item xs={12}>
                  <Typography noWrap sx={styling}>
                    {row?.siloC} | {row.wftaskname}
                  </Typography>
                </Grid>
                <Grid item xs={12}>
                  <Tooltip title={`updated by: ${row?.editor}`} placement='left'>
                    <TimeDifferenceTypography updatedAt={row.updatedAt} />
                  </Tooltip>
                </Grid>
              </Grid>
            </Box>)
          }
        </>
      )
    }
  },
  wfGroup: {
    flex: 0.3,
    field: 'wfgroupname',
    minWidth: 80,
    hide: true,
    headerName: 'Group',
    renderCell: ({ row }) => {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography noWrap sx={{ color: 'text.secondary', textTransform: 'capitalize' }}>
            {row?.wfgroupname ?? 'NA'}
          </Typography>
        </Box>
      )
    }
  },
  wfSLAEnd: {
    flex: 0.4,
    field: 'wfslaend',
    minWidth: 180,
    headerName: 'sla expires',
    renderCell: ({ row }) => {
      const slaEnd = row.wfslaend
      const timeDiffObject = getTimeDifferenceObject(slaEnd)
      //console.log("timeDiffObject", timeDiffObject)
      const isOverdue = timeDiffObject.isOverdue
      const hrs = timeDiffObject.totalHours

      const styling = {
        color: timeDiffObject.totalHours < 0 ? 'red' : timeDiffObject.totalHours < 2 ? 'orange' : 'inherit',
        fontWeight: timeDiffObject.totalHours < 2 ? 'bold' : 'normal',
      }

      return (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Grid>
            <Grid item xs={12}>
              <Typography noWrap sx={styling}>
                {getLocalDate(row.wfslaend)}
              </Typography>
            </Grid>
            <Grid item xs={12}>
              {timeDifferenceAsString(row?.wfslaend)}
            </Grid></Grid>
        </Box>
      )
    }
  },
  development:
  {
    flex: 0.4,
    field: 'developmentname',
    minWidth: 170,
    headerName: 'Development',
    renderCell: ({ row }) => {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Grid>
            <Grid item xs={12}>
              <Typography noWrap sx={{ color: 'text.secondary', textTransform: 'capitalize' }}>
                {row.developmentname}
              </Typography>
            </Grid>
            <Grid item xs={12}>
              {row.devcode}
            </Grid>
          </Grid>
        </Box>
      )
    }
  },
  deadline: {
    flex: 0.4,
    field: 'deadline',
    minWidth: 170,
    headerName: 'Activity date',
    renderCell: ({ row }) => {
      const endDate = row?.deadline
      const timeDiffObject = getTimeDifferenceObject(endDate)
      //console.log("timeDiffObject", timeDiffObject)
      const isOverdue = timeDiffObject.isOverdue
      const hrs = timeDiffObject.totalHours

      const styling = {
        color: timeDiffObject.totalHours < 0 ? 'red' : timeDiffObject.totalHours < 24 ? 'orange' : 'inherit',
        fontWeight: timeDiffObject.totalHours < 2 ? 'bold' : 'normal',
      }
      return (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Grid>
            <Grid item xs={12}>
              <Typography noWrap sx={styling}>
                {getLocalDate(row?.deadline)}
              </Typography>
            </Grid>
            <Grid item xs={12}>
              {timeDifferenceAsString(row?.deadline)}
            </Grid>
          </Grid>
        </Box>
      )
    }
  }
}
