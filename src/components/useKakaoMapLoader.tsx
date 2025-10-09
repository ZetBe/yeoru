// src/components/useKakaoMapLoader.ts

import { useApiKeys } from '@/context/apiKeysContext'
import { useKakaoLoader as useKakaoLoaderOrigin } from 'react-kakao-maps-sdk'

export default function useKakaoMapLoader() {
  const { kakaoMapApiKey } = useApiKeys()

  // 1. 훅을 최상단에서 조건 없이 호출합니다.
  // API 키가 없으면 라이브러리가 알아서 로드하지 않습니다.
  useKakaoLoaderOrigin({
    appkey: kakaoMapApiKey,
    libraries: ['services', 'clusterer', 'drawing'],
  })

  // 2. API 키가 없는 경우에 대한 에러 처리는 훅 호출 이후에 수행합니다.
  if (!kakaoMapApiKey) {
    if (process.env.NODE_ENV === 'development') {
      // throw new Error는 렌더링을 중단시키므로 규칙에 위배되지 않습니다.
      throw new Error(
        'Kakao Map API 키가 없습니다. .env.local 파일에 KAKAOMAP_API_KEY를 추가하고 개발 서버를 다시 시작하세요.',
      )
    }
  }
}