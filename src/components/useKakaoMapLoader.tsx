// src/components/useKakaoMapLoader.ts

import { useApiKeys } from '@/context/apiKeysContext'
import { useKakaoLoader as useKakaoLoaderOrigin } from 'react-kakao-maps-sdk'

export default function useKakaoMapLoader() {
  const APPKEY = useApiKeys()

  if (!APPKEY.kakaoMapApiKey) {
    if (process.env.NODE_ENV === 'development') {
      throw new Error(
        'Kakao Map API 키가 없습니다. .env.local 파일에 KAKAOMAP_API_KEY를 추가하고 개발 서버를 다시 시작하세요.',
      )
    }
    return
  }

  useKakaoLoaderOrigin({
    appkey: APPKEY.kakaoMapApiKey, // .env.local 파일에 키를 저장하세요
    libraries: ['services', 'clusterer', 'drawing'],
  })
}
