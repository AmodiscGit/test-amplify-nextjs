import { useEffect } from 'react'
import { useAuth } from 'src/s48/Hooks/useAuth'
// ** Next Import
import Link from 'next/link'

// ** MUI Components
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import useMediaQuery from '@mui/material/useMediaQuery'
import { styled, useTheme } from '@mui/material/styles'

// ** Icon Imports
import Icon from 'src/@core/components/icon'
import { combineSimilarEmojiTestData } from '@iconify/utils/lib/emoji/test/similar'

const LinkStyled = styled(Link)(({ theme }) => ({
  display: 'flex',
  fontSize: '1rem',
  alignItems: 'center',
  textDecoration: 'none',
  justifyContent: 'center',
  color: theme.palette.primary.main
}))

export const ResetSuccess = props => {
  const auth = useAuth()
  const { email, password } = props

  //console.log(`EnterVerificationCode, userEmail`, userEmail)
  useEffect(() => {
    console.log('Reset success')
    auth.login({ email, password }, () => {
      setError('email', {
        type: 'manual',
        message: 'Email or Password is invalid'
      })
    })
  }, [])

  return (
    <>
      <Box sx={{ my: 6 }}>
        <Typography sx={{ mb: 1.5, fontWeight: 500, fontSize: '1.625rem', lineHeight: 1.385 }}>
          Reset successful. Logging you in - please wait.
        </Typography>
        {/* {message ? (
          <Typography sx={{ color: 'red', mb: 1.5, fontWeight: 50, fontSize: '1rem', lineHeight: 1.385 }}>
            {message}
          </Typography>
        ) : null} */}
      </Box>

      <Typography sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', '& svg': { mr: 1 } }}>
        <LinkStyled href='/login'>
          <Icon fontSize='1.25rem' icon='tabler:chevron-left' />
          <span>Back to login</span>
        </LinkStyled>
      </Typography>
    </>
  )
}

export default ResetSuccess
