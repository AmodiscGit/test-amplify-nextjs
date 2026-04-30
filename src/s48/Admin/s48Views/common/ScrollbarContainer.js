import React from 'react';
import PerfectScrollbar from 'react-perfect-scrollbar';
import 'react-perfect-scrollbar/dist/css/styles.css';

const ScrollableContainer = ({ height, style, children }) => {
  const containerStyle = {
    height: height ? height : 'calc(100% - 5%)',
    overflowY: 'hidden',
    ...style
  };

  return (
    <PerfectScrollbar style={containerStyle}>
      {children}
    </PerfectScrollbar>
  );
};

export default ScrollableContainer;
