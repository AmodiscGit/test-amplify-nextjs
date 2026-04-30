import { useState, useEffect } from 'react'
import { confirmResetPassword } from 'aws-amplify/auth'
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
import ResetSuccess from './ResetSuccess'

const LinkStyled = styled(Link)(({ theme }) => ({
  display: 'flex',
  fontSize: '1rem',
  alignItems: 'center',
  textDecoration: 'none',
  justifyContent: 'center',
  color: theme.palette.primary.main
}))

export const EnterVerificationCode = props => {
  const { userEmail, setStatus, status } = props
  const [code, setCode] = useState(null)
  const [pwA, setPwA] = useState(null)
  const [pwB, setPwB] = useState(null)
  const [validationStatus, setValidationStatus] = useState('INVALID')
  const [message, setMessage] = useState('')
  const [localStatus, setLocalStatus] = useState('RESET')

  useEffect(() => {
    setMessage(null)
    let codeValid = false
    if (code) {
      const pattern = /^[a-zA-Z0-9]{6}$/
      codeValid = pattern.test(code)
      if (codeValid === false) {
        console.log(`VERIFICATION CODE INVALID`)
        setValidationStatus('INVALID')
        setMessage('Validation code is a 6 digit numeric code')
      }
    }

    let pwValid = false
    if (pwA && codeValid === true) {
      const regex = /^(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{8,}$/
      pwValid = regex.test(pwA)
      if (pwValid === false) {
        setValidationStatus('INVALID')
        if (pwB) {
          setMessage('Passwords must be at least 8 chars have a number and a special char')
        }
      }
    }

    if (pwA !== pwB && codeValid === true && pwValid === true) {
      setValidationStatus('INVALID')
      if (pwB) {
        setMessage('Passwords do not match')
      } else {
        setMessage('Enter the password again')
      }
    }

    if (codeValid === true && pwValid === true) {
      console.log(`END SET VALID`)
      setValidationStatus('VALID')
    } else {
      console.log(`END SET INVALID`)
      setValidationStatus('INVALID')
    }
  }, [code, pwA, pwB])

  const sendVerification = async () => {
    if (validationStatus === 'VALID')
      try {
        await confirmResetPassword({ username: userEmail, confirmationCode: code, newPassword: pwA })
        setLocalStatus('SUCCESS')
        console.log('Password reset successfully.')
      } catch (error) {
        setMessage('The reset failed. You either have the wrong code or its expired.')
        //console.error('Error resetting password:', error);
      }
  }

  //console.log(`EnterVerificationCode, userEmail`, userEmail)
  return (
    <>
      {localStatus === 'RESET' ? (
        <>
          <Box sx={{ my: 6 }}>
            <Typography sx={{ mb: 1.5, fontWeight: 500, fontSize: '1.625rem', lineHeight: 1.385 }}>
              A verification code has been sent to your email
            </Typography>
            {message ? (
              <Typography sx={{ color: 'red', mb: 1.5, fontWeight: 50, fontSize: '1rem', lineHeight: 1.385 }}>
                {message}
              </Typography>
            ) : null}
          </Box>
          <form
            noValidate
            autoComplete='off'
            onSubmit={e => {
              e.preventDefault()
              if (e.currentTarget.checkValidity()) {
                // Proceed with verification
              } else {
                // Handle invalid form, possibly by setting state to display an error message
                console.error('Invalid input')
              }
            }}
          >
            {/* Your existing TextField and Button components */}
            <TextField
              inputProps={{
                pattern: '\\d{6}', // Ensures the input is exactly six digits
                title: 'Please enter a 6-digit code', // Tooltip text when the pattern does not match
                maxLength: 6 // Ensures no more than 6 digits can be entered
              }}
              onChange={evt => setCode(evt.target.value)}
              required
              autoFocus
              autoComplete='off'
              type='text'
              label='Verification code'
              sx={{ display: 'flex', mb: 4 }}
            />
            <TextField
              autoComplete='off'
              required
              type='password'
              label='Enter new password'
              sx={{ display: 'flex', mb: 4 }}
              onChange={evt => setPwA(evt.target.value)}
            />
            <TextField
              autoComplete='off'
              required
              type='password'
              label='Re enter password'
              sx={{ display: 'flex', mb: 4 }}
              onChange={evt => setPwB(evt.target.value)}
            />
            <Button
              disabled={validationStatus !== 'VALID'}
              onClick={sendVerification}
              fullWidth
              size='large'
              type='submit'
              variant='contained'
              sx={{ mb: 4 }}
            >
              Submit
            </Button>
            <Button
              onClick={() => {
                setStatus('PENDING')
              }}
              fullWidth
              size='large'
              type='submit'
              variant='contained'
              sx={{ mb: 4 }}
            >
              Request code again
            </Button>
            <Typography sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', '& svg': { mr: 1 } }}>
              <LinkStyled href='/login'>
                <Icon fontSize='1.25rem' icon='tabler:chevron-left' />
                <span>Back to login</span>
              </LinkStyled>
            </Typography>
          </form>
        </>
      ) : null}
      {localStatus === 'SUCCESS' ? <ResetSuccess email={userEmail} password={pwA} /> : null}
    </>
  )
}

export default EnterVerificationCode
