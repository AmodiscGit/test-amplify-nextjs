'use client';

import { brandColours } from "amostyles/brandColours";
import { S48SignUp } from "src/s48ReactComponents";

const Signup = () => (
  <S48SignUp
    successRedirect="/app/welcome-to-vfp"
    loginPath="/login"
    loginText="Sign in"
    loginButtonStyle={{ backgroundColor: brandColours.lightColour, color: "#fff" }}
    minorButtonStyle={{ color: brandColours.alertColour }}
    forgotPath="/forgotpassword"
    sx={{ mt: 8 }}  
  />
);

Signup.guestGuard = true;
Signup.authGuard = false;

export default Signup;