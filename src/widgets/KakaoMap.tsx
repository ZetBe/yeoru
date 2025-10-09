// src/components/KakaoMap.tsx

import { Map, MapMarker, CustomOverlayMap, Polyline } from 'react-kakao-maps-sdk'
import type { Point, Waypoint } from '@/shared/types'
import React from 'react'

const PointMarkerLabel: React.FC<{ label: string }> = ({ label }) => {
  return (
    <div className="flex flex-col items-center">
      {/* 카드 본문 */}
      <div className="rounded-md border border-foreground/50 bg-background px-3 py-1.5 text-sm font-semibold text-foreground shadow-lg">
        {label}
      </div>
      {/* 카드 꼬리 (CSS로 삼각형 모양 생성) */}
      <div className="-mt-1.5 h-3 w-3 rotate-45 border-b border-r border-foreground/50 bg-background" />
    </div>
  )
}

const PointMarker: React.FC<{
  position: Point
  label: string
  type: 'start' | 'waypoint' | 'end'
}> = ({ position, label, type }) => {
  return (
    <>
      {/* 마커 위에 표시될 커스텀 라벨 */}
      <CustomOverlayMap position={position} yAnchor={1}>
        <PointMarkerLabel label={label} />
      </CustomOverlayMap>
    </>
  )
}

const KakaoMap: React.FC<{
  points: {
    startPoint: Point | null
    waypoints: Waypoint[]
    endPoint: Point | null
  }
  results: {
    laneData: Point[][][] | null
    selectedPathIndices: number[]
  }
  onMapClick: (
    map: kakao.maps.Map,
    mouseEvent: kakao.maps.event.MouseEvent
  ) => void
}> = ({ points, results, onMapClick }) => {
  const { startPoint, waypoints, endPoint } = points
  const { laneData, selectedPathIndices } = results

  return (
    <div className="h-full flex-1">
      <Map
        center={{ lat: 37.566826, lng: 126.9786567 }}
        style={{ width: '100%', height: '100%' }}
        level={6}
        onClick={onMapClick}
      >
        {startPoint && (
          <PointMarker position={startPoint} label="출발" type="start" />
        )}
        {waypoints.map((waypoint, index) => (
          <PointMarker 
            key={index} 
            position={{ lat: parseFloat(waypoint.place.y), lng: parseFloat(waypoint.place.x) }}
            label={waypoint.shortAddress} 
            type="waypoint" 
          />
        ))}
        {endPoint && (
          <PointMarker position={endPoint} label="도착" type="end" />
        )}

        <Polyline
          path={[
            startPoint,
            ...waypoints.map(w => ({ lat: parseFloat(w.place.y), lng: parseFloat(w.place.x) })),
            endPoint,
          ].filter((p): p is Point => 
            p !== null && !isNaN(p.lat) && !isNaN(p.lng)
          )}
          strokeWeight={5}
          strokeColor="#FF0000"
          strokeOpacity={0.7}
        />
      </Map>
    </div>
  )
}

export default KakaoMap
