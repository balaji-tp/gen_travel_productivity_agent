import { GPSPoint } from './types';

export function calculateDistance(p1: GPSPoint, p2: GPSPoint): number {
  const R = 6371;
  const dLat = (p2.lat - p1.lat) * (Math.PI / 180);
  const dLng = (p2.lng - p1.lng) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(p1.lat * (Math.PI / 180)) * Math.cos(p2.lat * (Math.PI / 180)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getTransportType(speedKmh: number) {
  if (speedKmh <= 5) return { type: 'Walking', icon: '🚶' };
  if (speedKmh <= 25) return { type: 'Cycling', icon: '🚲' };
  if (speedKmh <= 60) return { type: 'Car/Auto', icon: '🚗' };
  if (speedKmh <= 100) return { type: 'Bus/Train', icon: '🚌' };
  return { type: 'Flight', icon: '✈️' };
}

export function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map(v => v.toString().padStart(2, '0')).join(':');
}
