import { useState, useEffect } from 'react';
import Alert from '@mui/material/Alert';

export const FileValidationErrors = (props) => {
  const { errorList } = props;
  const [visibleErrors, setVisibleErrors] = useState([]);

  useEffect(() => {
    //console.log("???? Error list control", errorList)
    if (errorList && errorList.length > 0) {
      setVisibleErrors(errorList)

      const timer = setTimeout(() => {
        setVisibleErrors([]);
      }, 10000);

      return () => clearTimeout(timer);
    }
  }, [errorList]);

  if (visibleErrors && visibleErrors.length) {
    return (
      <div className='demo-space-y' style={{ marginTop: '10px' }}>
        {visibleErrors.map((error, index) => (
          <Alert key={index} variant='filled' severity='error'>
            {error}
          </Alert>
        ))}
      </div>
    );
  } else { return null }

};

export default FileValidationErrors;
