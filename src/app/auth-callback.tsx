import { Redirect } from 'expo-router';

// Google sends people back here after signing in. The sign-in screen picks up
// the result itself, so this only needs to step out of the way.
export default function AuthCallback() { return <Redirect href="/" />; }
