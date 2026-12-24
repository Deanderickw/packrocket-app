import * as Location from 'expo-location';
import { Platform } from 'react-native';

// "Use my current location": asks iOS for permission only when the person taps it, then turns the
// position into a ZIP (or city and state) to search by. Nothing about the position is stored or sent
// except that ZIP or city.
export async function currentPlace(): Promise<string> {
  if (Platform.OS === 'web') throw new Error('Type your city or ZIP here.');
  const p = await Location.requestForegroundPermissionsAsync();
  if (!p.granted) throw new Error('Location is off for PackRocket. Type your city or ZIP instead, or turn location on in Settings.');
  const pos = (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000, requiredAccuracy: 5000 }))
    ?? await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), new Promise<never>((_, no) => setTimeout(() => no(new Error("Couldn't find your location. Type your city or ZIP instead.")), 15000))]);
  const [a] = await Location.reverseGeocodeAsync({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
  if (a?.isoCountryCode && a.isoCountryCode !== 'US') throw new Error('PackRocket works in the United States for now.');
  if (a?.postalCode && /^\d{5}/.test(a.postalCode)) return a.postalCode.slice(0, 5);
  if (a?.city && a?.region) return `${a.city}, ${a.region}`;
  throw new Error("Couldn't find your location. Type your city or ZIP instead.");
}
