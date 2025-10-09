
import { Place, Point } from '@/types'

interface KakaoApiResponse {
  documents: Place[];
}

/**
 * Kakao Maps JavaScript SDK가 로드되었는지 확인합니다.
 * @returns 로드되었으면 true, 아니면 false
 */
function isKakaoMapsLoaded(): boolean {
  return typeof window !== 'undefined' && !!window.kakao && !!window.kakao.maps;
}

/**
 * 좌표를 주소로 변환합니다. (Reverse Geocoding)
 * @param point 변환할 좌표 { lat, lng }
 * @returns 주소 문자열 또는 null Promise
 */
export const coordToAddress = (point: Point): Promise<string | null> => {
  return new Promise((resolve) => {
    if (!isKakaoMapsLoaded()) {
      console.error('Kakao Maps script not loaded.');
      return resolve(null);
    }
    const geocoder = new window.kakao.maps.services.Geocoder();
    geocoder.coord2Address(point.lng, point.lat, (result, status) => {
      if (status === window.kakao.maps.services.Status.OK && result[0]?.address) {
        resolve(result[0].address.address_name);
      } else {
        resolve(null); // 실패 시 null 반환
      }
    });
  });
};

/**
 * 키워드로 주변 장소를 검색하고, 결과 목록을 반환합니다.
 * @param center 검색 중심 좌표 { lat, lng }
 * @param radius 검색 반경 (미터)
 * @param keyword 검색할 키워드
 * @returns 장소 목록(Place[]) Promise
 */
export const searchNearbyPlace = (center: Point, radius: number, keyword: string): Promise<Place[]> => {
  return new Promise((resolve) => {
    if (!isKakaoMapsLoaded()) {
      console.error('Kakao Maps script not loaded.');
      return resolve([]);
    }
    const places = new window.kakao.maps.services.Places();
    const callback = (result: Place[], status: kakao.maps.services.Status) => {
      if (status === window.kakao.maps.services.Status.OK) {
        const validResults = result.filter(place => place.x && place.y);
        resolve(validResults);
      } else {
        resolve([]); // 검색 결과가 없거나 에러 발생 시 빈 배열 반환
      }
    };
    places.keywordSearch(keyword, callback, {
      location: new window.kakao.maps.LatLng(center.lat, center.lng),
      radius: radius,
      size: 5, // 5개의 결과를 가져옴
    });
  });
};
