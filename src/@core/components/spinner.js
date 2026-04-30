'use client';

import React from "react";
import { CircularProgress, Box } from "@mui/material";

const Spinner = ({ sx, size = 40, ...props }) => {
  return (
    <Box 
      display="flex" 
      justifyContent="center" 
      alignItems="center" 
      sx={{ 
        width: "100%", 
        height: "100%", 
        ...sx 
      }} 
      {...props}
    >
      <CircularProgress size={size} />
    </Box>
  );
};

export default Spinner;