import { geocodeAsync } from 'expo-location';

/**
 * An address's position on the map, so an event shows up in nearby searches.
 * Best effort: null when the address can't be found or geocoding isn't available.
 */
export async function geocode(address: string): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const [hit] = await geocodeAsync(address);
    return hit ? { latitude: hit.latitude, longitude: hit.longitude } : null;
  } catch {
    return null;
  }
}
