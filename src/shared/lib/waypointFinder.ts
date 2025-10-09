import type { Point, Place, Waypoint } from '@/types';
import { coordToAddress, searchNearbyPlace } from '@/lib/kakaoApi';
import { cities } from '@/shared/data/cities';
import { GENERIC_KEYWORDS } from '@/lib/constants';

// Fisher-Yates (aka Knuth) Shuffle 알고리즘
function shuffle<T>(array: T[]): T[] {
  let currentIndex = array.length;
  let randomIndex;

  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;

    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex],
      array[currentIndex],
    ];
  }

  return array;
}

export async function findWaypoints(
  startPoint: Point,
  endPoint: Point,
  numWaypoints: number,
  // searchRadius를 인자로 받도록 수정 (기본값 20km)
  searchRadius: number = 20000
): Promise<Waypoint[]> {
  const startAddressFull = await coordToAddress(startPoint);
  const endAddressFull = await coordToAddress(endPoint);

  if (!startAddressFull || !endAddressFull) {
    console.error('출발지 또는 도착지 주소를 확인할 수 없습니다.');
    return [];
  }

  const startCityName = startAddressFull.split(' ')[0];
  const endCityName = endAddressFull.split(' ')[0];

  // ==================================================================
  //           여유 공간(Padding)을 추가하여 후보 도시 필터링
  // ==================================================================
  
  // 1. 위도/경도의 최대, 최소값 정의
  const latMax = Math.max(startPoint.lat, endPoint.lat);
  const latMin = Math.min(startPoint.lat, endPoint.lat);
  const lngMax = Math.max(startPoint.lng, endPoint.lng);
  const lngMin = Math.min(startPoint.lng, endPoint.lng);

  // 2. 사각형의 너비와 높이에 기반한 '여유 공간(padding)' 계산 (각각 20%)
  const latPadding = (latMax - latMin) * 0.2;
  const lngPadding = (lngMax - lngMin) * 0.2;

  const candidateCities = cities.filter((city) => {
    // 1. 출발/도착 도시 제외
    const isStartOrEnd = 
      startCityName.includes(city.name) || endCityName.includes(city.name);
    if (isStartOrEnd) return false;

    // 2. '여유 공간'이 추가된 확장된 사각형 범위 내에 있는지 확인
    const isWithinBounds = 
      city.latitude > (latMin - latPadding) &&
      city.latitude < (latMax + latPadding) &&
      city.longitude > (lngMin - lngPadding) &&
      city.longitude < (lngMax + lngPadding);
      
    return isWithinBounds;
  });

  // [디버깅 로그] 필터링 후 남은 후보 도시 수 확인
  console.log(`[findWaypoints] Found ${candidateCities.length} candidates within EXPANDED bounds.`);
  
  // 후보 도시 목록을 무작위로 섞음 (시도 순서를 랜덤화)
  const shuffledCandidates = shuffle(candidateCities);
  const newWaypoints: Waypoint[] = [];
  const usedCityNames = new Set<string>();

  // ==================================================================
  //     목표한 경유지 개수를 채울 때까지 탐색하는 견고한 루프
  // ==================================================================
  while (newWaypoints.length < numWaypoints && shuffledCandidates.length > 0) {
    // 시도해볼 후보 도시가 없으면 중단
    const city = shuffledCandidates.pop();
    if (!city || usedCityNames.has(city.name)) {
      continue;
    }

    const cityCenter: Point = {
      lat: city.latitude,
      lng: city.longitude,
    };

    // 키워드 목록을 섞어서 다양한 키워드로 재시도
    const shuffledKeywords = shuffle([...GENERIC_KEYWORDS]);

    for (const keyword of shuffledKeywords) {
      const places = await searchNearbyPlace(cityCenter, searchRadius, keyword);

      if (places.length > 0) {
        const place = places[Math.floor(Math.random() * places.length)];
        const placePoint: Point = {
          lat: parseFloat(place.y),
          lng: parseFloat(place.x),
        };

        const address = await coordToAddress(placePoint);
        const shortAddress =
          address?.split(' ').slice(0, 2).join(' ') || city.name;

        newWaypoints.push({ place, shortAddress });
        usedCityNames.add(city.name);
        break; // 경유지를 찾았으므로 다른 키워드로 더 시도할 필요 없음
      }
    }
  }

  // ==================================================================
  //           찾아낸 경유지들을 경로 방향에 맞게 정렬
  // ==================================================================
  const latDifference = startPoint.lat - endPoint.lat;
  const lngDifference = startPoint.lng - endPoint.lng;

  if (Math.abs(latDifference) > Math.abs(lngDifference)) { // 남-북 이동이 주축
    newWaypoints.sort((a, b) => {
      const latA = parseFloat(a.place.y);
      const latB = parseFloat(b.place.y);
      return latDifference > 0 ? latB - latA : latA - latB; // 남쪽으로 갈 때 내림차순
    });
  } else { // 동-서 이동이 주축
    newWaypoints.sort((a, b) => {
      const lngA = parseFloat(a.place.x);
      const lngB = parseFloat(b.place.x);
      return lngDifference > 0 ? lngB - lngA : lngA - lngB; // 서쪽으로 갈 때 내림차순
    });
  }

  return newWaypoints;
}