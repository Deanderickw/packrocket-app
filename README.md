# PackRocket for iPhone

Built with Expo (React Native). The app opens in **demo mode**: sample movers and a pretend booking, so every step can be tried safely.
Turn demo mode off in Settings (the person icon on Home) to browse real movers through `packrocket-api`.

## Try it on your iPhone
1. Install [Node.js](https://nodejs.org) on your computer and **Expo Go** on your iPhone.
2. In this folder run `npm install`, then `npx expo start`.
3. Point your iPhone camera at the QR code. Phone and computer must be on the same Wi-Fi.

## Send it to TestFlight
1. In this folder run `npx testflight`.
2. Sign in to Expo, then to Apple, when it asks. It creates the app, signs it, builds it and uploads it.
3. In App Store Connect, open TestFlight and add testers.

The first build has to start from a computer, because Apple sign-in happens there. The app id is `co.packrocket.app` in `app.json`. Change it before the first build if you want a different one, because it is permanent after that.

## What is real and what is not
| Part | Now |
| --- | --- |
| Home, swipe, list, map, profiles, item list, compare | Working |
| Real movers | Read from `packrocket-api` when demo mode is off |
| Requests, offers, chat, booking | Demo only. Off for real movers |
| $1.49 fee | Demo only. No payment code is included |
| Accounts | Not built yet |
| AI video scan | Not built yet. "My stuff" is a manual list |

## Where things are
- `src/app` screens, `src/ui` look and artwork, `src/lib` data
- `src/lib/movers.ts` talks to the server. `src/lib/sample.ts` holds the demo movers
- `npm run check` checks the code for mistakes
