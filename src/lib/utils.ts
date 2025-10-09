// src/lib/utils.ts

import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { Point } from '@/types'

// 이 파일은 shadcn/ui 설치 시 자동으로 생성되는 파일입니다.
// 기존에 있던 cn 함수는 그대로 두시면 됩니다.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** * 두 지점 간의 직선 거리를 미터(m) 단위로 계산합니다. (Haversine 공식)
 * @param p1 첫 번째 지점의 좌표 { lat, lng }
 * @param p2 두 번째 지점의 좌표 { lat, lng }
 * @returns 두 지점 사이의 거리 (미터)
 */
export function getDistance(p1: Point, p2: Point): number {
  const R = 6371e3 // 지구 반지름 (미터)
  const φ1 = (p1.lat * Math.PI) / 180
  const φ2 = (p2.lat * Math.PI) / 180
  const Δφ = ((p2.lat - p1.lat) * Math.PI) / 180
  const Δλ = ((p2.lng - p1.lng) * Math.PI) / 180

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c // 거리 (미터)
}

export function getRandomPointInRadius(center: Point, radius: number): Point {
  const y0 = center.lat;
  const x0 = center.lng;
  const rd = radius / 111300; // about 111300 meters in one degree

  const u = Math.random();
  const v = Math.random();

  const w = rd * Math.sqrt(u);
  const t = 2 * Math.PI * v;
  const x = w * Math.cos(t);
  const y = w * Math.sin(t);

  const newX = x / Math.cos(y0 * Math.PI / 180);

  return { lat: y0 + y, lng: x0 + newX };
}

export function getPointAlongPath(p1: Point, p2: Point, fraction: number): Point {
  const toRad = (deg: number) => deg * Math.PI / 180;
  const toDeg = (rad: number) => rad * 180 / Math.PI;

  const lat1 = toRad(p1.lat);
  const lng1 = toRad(p1.lng);
  const lat2 = toRad(p2.lat);
  const lng2 = toRad(p2.lng);

  const d = 2 * Math.asin(Math.sqrt(Math.pow(Math.sin((lat1 - lat2) / 2), 2) + Math.cos(lat1) * Math.cos(lat2) * Math.pow(Math.sin((lng1 - lng2) / 2), 2)));

  const A = Math.sin((1 - fraction) * d) / Math.sin(d);
  const B = Math.sin(fraction * d) / Math.sin(d);

  const x = A * Math.cos(lat1) * Math.cos(lng1) + B * Math.cos(lat2) * Math.cos(lng2);
  const y = A * Math.cos(lat1) * Math.sin(lng1) + B * Math.cos(lat2) * Math.sin(lng2);
  const z = A * Math.sin(lat1) + B * Math.sin(lat2);

  const lat = toDeg(Math.atan2(z, Math.sqrt(Math.pow(x, 2) + Math.pow(y, 2))));
  const lng = toDeg(Math.atan2(y, x));

  return { lat, lng };
}
