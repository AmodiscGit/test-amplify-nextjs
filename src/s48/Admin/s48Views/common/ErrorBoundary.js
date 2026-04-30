import React, { useState, useEffect } from 'react';

const CustomErrorBoundary = (props) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (hasError) {
      // Perform any necessary cleanup or error handling
      console.error('An error occurred. Please try again later.');
    }
  }, [hasError]);

  const handleCatchError = (error, errorInfo) => {
    // Handle the error, log it, or perform any necessary actions
    console.error(error);
    console.error(errorInfo);
    setHasError(true);
  };

  if (hasError) {
    // Render fallback UI for the error case
    return <p>An error occurred. Please try again later.</p>;
  }

  // Render the children if there are no errors
  return (
    <React.ErrorBoundary FallbackComponent={ErrorFallback} onError={handleCatchError}>
      {props.children}
    </React.ErrorBoundary>
  );
};

// Optional: Custom fallback UI component
const ErrorFallback = () => {
  return <p>An error occurred. Please try again later.</p>;
};

export default CustomErrorBoundary
