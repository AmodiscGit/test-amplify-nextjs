import { useState, useEffect } from 'react'
// Updated imports for newer AWS Amplify version
import { resetPassword, confirmResetPassword } from 'aws-amplify/auth'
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

const LinkStyled = styled(Link)(({ theme }) => ({
  display: 'flex',
  fontSize: '1rem',
  alignItems: 'center',
  textDecoration: 'none',
  justifyContent: 'center',
  color: theme.palette.primary.main
}))

export const RequestVerificationCode = props => {
  const { userEmail, setUserEmail, setStatus } = props
  const [userName, setUserName] = useState(null)

  const handleForgotPassword = async () => {
    try {
      // Updated to use new API pattern with structured parameters
      const data = await resetPassword({ username: userEmail })
      //console.log('Password reset code sent successfully:', data);
      setStatus('SENT')
      return data // Data returned might differ based on Amplify version
    } catch (error) {
      console.error('Error initiating forgot password:', error)
      setStatus('ERROR')
    }
  }

  const validateAndSetEmail = input => {
    // Define a list of valid top-level domains
    const validDomains = [
      'com',
      'net',
      'org',
      'gov',
      'edu',
      'co.uk',
      'us',
      'io',
      'tech',
      'ai',
      'app',
      'xyz',
      'info',
      'biz',
      'me',
      'co',
      'ca',
      'de',
      'fr',
      'jp',
      'cn',
      'in',
      'uk',
      'au',
      'ru',
      'ch',
      'it',
      'nl',
      'es',
      'se',
      'no',
      'fi',
      'dk',
      'be',
      'br',
      'za',
      'tv',
      'cc',
      'mobi',
      'name',
      'pro',
      'top',
      'site',
      'online',
      'store',
      'cloud',
      'dev',
      'live',
      'space',
      'world',
      'solutions',
      'agency',
      'digital',
      'group',
      'media',
      'today',
      'news',
      'company',
      'systems',
      'services'
    ]

    // Create a regex from the list of valid domains
    const domainRegexPart = validDomains.join('|')

    // Regular expression for validating email with specific TLDs
    const emailRegex = new RegExp(`^[^\\s@]+@[^\\s@]+\\.(${domainRegexPart})$`, 'i')

    if (emailRegex.test(input)) {
      setUserEmail(input)
    } else {
      setUserEmail(null)
    }
  }

  return (
    <>
      <Box sx={{ my: 6 }}>
        <Typography sx={{ mb: 1.5, fontWeight: 500, fontSize: '1.625rem', lineHeight: 1.385 }}>
          Reset your password or set up for the first time
        </Typography>
        <Typography sx={{ color: 'text.secondary' }}>
          Enter your email and we&prime;ll send you a verification code to reset your password
        </Typography>
      </Box>
      <form noValidate autoComplete='off' onSubmit={e => e.preventDefault()}>
        <TextField
          autoFocus
          autoComplete='off'
          type='email'
          label='Email'
          sx={{ display: 'flex', mb: 4 }}
          onChange={evt => validateAndSetEmail(evt.target.value)}
        />
        <Button
          disabled={!userEmail}
          fullWidth
          size='large'
          type='submit'
          variant='contained'
          sx={{ mb: 4 }}
          onClick={handleForgotPassword}
        >
          Send reset link
        </Button>
        <Button
          disabled={!userEmail}
          fullWidth
          size='large'
          type='submit'
          variant='contained'
          sx={{ mb: 4 }}
          onClick={() => {
            setStatus('SENT')
          }}
        >
          I have the code
        </Button>
        <Typography sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', '& svg': { mr: 1 } }}>
          <LinkStyled href='/login'>
            <Icon fontSize='1.25rem' icon='tabler:chevron-left' />
            <span>Back to login</span>
          </LinkStyled>
        </Typography>
      </form>
    </>
  )
}

export default RequestVerificationCode
