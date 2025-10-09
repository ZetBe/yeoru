// src/app/page.tsx
'use client'
import useKakaoMapLoader from '@/components/useKakaoMapLoader'
import KakaoMap from '@/widgets/KakaoMap'
import Sidebar from '@/widgets/Sidebar'
import { useTransitSearch } from '@/features/useTransitSearch'

export default function Home() {
  useKakaoMapLoader()

  const transitSearchProps = useTransitSearch()

  return (
    <div className="flex flex-col md:flex-row h-screen">
      <Sidebar {...transitSearchProps} />
      <main className="flex-1 h-full md:h-screen">
        <KakaoMap
          points={transitSearchProps.points}
          results={transitSearchProps.results}
          onMapClick={transitSearchProps.actions.handleMapClick}
        />
      </main>
    </div>
  )
}
