import { useQuery } from '@tanstack/react-query';
import { geocode } from './geocode';
import type { LatLng } from './leaflet';

/** Where to centre a map: the coordinates if there are any, else the address looked up (best effort). */
export function useMapPoint(lat: number | null | undefined, lng: number | null | undefined, address?: string | null): LatLng | null {
  const has = lat != null && lng != null;
  const q = useQuery({
    queryKey: ['geocode', address ?? ''],
    queryFn: async () => {
      const hit = await geocode(address!);
      return hit ? { lat: hit.latitude, lng: hit.longitude } : null;
    },
    enabled: !has && !!address?.trim(),
    staleTime: Infinity,
    gcTime: 60 * 60_000,
  });
  return has ? { lat, lng } : (q.data ?? null);
}
