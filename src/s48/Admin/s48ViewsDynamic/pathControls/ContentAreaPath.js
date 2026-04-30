import { useState, useEffect } from 'react'
import Grid from '@mui/material/Breadcrumbs';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';

import Icon from 'src/@core/components/icon'

export const ContentAreaPath = (props) => {
  const { store } = props
  //console.log(`ContentAreaPath`, store?.contentAreaPath)
  //console.log(`activeSubNav`, store?.activeSubNav)

  const gotoModuleRoot = (event) => {
    event.preventDefault()
    console.log(`gotoModuleRoot`)
  }

  return (
    <Breadcrumbs separator="›" aria-label="breadcrumb" sx={{ fontSize: '11px' }}>
      <Link underline="hover" color="inherit" onClick={gotoModuleRoot}>
        {store?.activeSubNav?.name ?? 'Home'}
      </Link>
      {store?.contentAreaPath?.map((item, index) => (
        <Link underline="hover" color="inherit" key={index}>
          {item.name}
        </Link>
      ))}
    </Breadcrumbs>
  )
}

export default ContentAreaPath
