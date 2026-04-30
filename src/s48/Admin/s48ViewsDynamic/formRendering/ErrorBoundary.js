import React from 'react'
import { Box, Button, Typography } from '@mui/material'

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null, errorInfo: null }
  }

  /**
   * Update state so the next render will show the fallback UI.
   * This method is invoked after an error has been thrown by a descendant component.
   */
  static getDerivedStateFromError(error) {
    return { error }
  }

  /**
   * Log error details for monitoring.
   */
  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo })
    // You can also log the error to an error reporting service here
  }

  /**
   * Reset the error state when specific props change.
   * This allows for automatic recovery when, for example, navigating to a new route.
   */
  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey) {
      this.resetErrorBoundary()
    }
  }

  /**
   * Method to manually reset the error state.
   * Can be triggered by a button click or other user interaction.
   */
  resetErrorBoundary = () => {
    this.setState({ error: null, errorInfo: null })
  }

  render() {
    if (this.state.errorInfo) {
      // Error path: display fallback UI with options to retry
      return (
        <Box sx={{ padding: '20px' }}>
          <Typography>There was a problem displaying this layout.</Typography>
          <Button onClick={this.resetErrorBoundary}>Retry</Button>
          {/* Optional: Provide additional controls for the user */}
          <details style={{ whiteSpace: 'pre-wrap' }}>
            <summary>Click for error details</summary>
            {this.state.error && this.state.error.toString()}
            <br />
            {this.state.errorInfo.componentStack}
          </details>
        </Box>
      )
    }

    // Normal rendering path: render child components
    return this.props.children
  }
}

export default ErrorBoundary
