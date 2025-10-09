'use client'
import React, { useState, useEffect } from 'react'
import { Map, MapMarker, CustomOverlayMap, Polyline } from 'react-kakao-maps-sdk'
import type { Point, Waypoint } from '@/types'

// --- 라벨 UI 컴포넌트 ---
const PointMarkerLabel: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex flex-col items-center -translate-y-2">
    <div className="rounded-md border border-foreground/50 bg-background px-3 py-1.5 text-sm font-semibold text-foreground shadow-lg">
      {label}
    </div>
    <div className="-mt-1.5 h-3 w-3 rotate-45 border-b border-r border-foreground/50 bg-background" />
  </div>
)

// --- 마커와 라벨을 함께 렌더링하는 컴포넌트 ---
const PointMarker: React.FC<{ position: Point; label: string }> = ({ position, label }) => (
  <>
    {/* [수정] Point 타입을 그대로 전달합니다. */}
    <MapMarker position={position} />
    <CustomOverlayMap position={position} yAnchor={2.5}>
      <PointMarkerLabel label={label} />
    </CustomOverlayMap>
  </>
)

// --- KakaoMap 컴포넌트 ---
type KakaoMapProps = {
  points: {
    startPoint: Point | null
    waypoints: Waypoint[]
    endPoint: Point | null
  }
  results: {
    laneData: ((Point[][] | null)[]) | null
    selectedPathIndices: number[]
  }
  onMapClick: (map: kakao.maps.Map, mouseEvent: kakao.maps.event.MouseEvent) => void
}

const KakaoMap: React.FC<KakaoMapProps> = ({ points, results, onMapClick }) => {
  const { startPoint, waypoints, endPoint } = points
  const { laneData, selectedPathIndices } = results
  const [map, setMap] = useState<kakao.maps.Map>()

  useEffect(() => {
    if (!map) return
    const allPoints = [
      startPoint,
      ...waypoints.map(w => ({ lat: parseFloat(w.place.y), lng: parseFloat(w.place.x) })),
      endPoint,
    ].filter((p): p is Point => p !== null)

    if (allPoints.length > 1) {
      const bounds = new kakao.maps.LatLngBounds()
      // map.setBounds는 순수 API 함수이므로 new kakao.maps.LatLng() 변환이 필요합니다.
      allPoints.forEach(p => bounds.extend(new kakao.maps.LatLng(p.lat, p.lng)))
      map.setBounds(bounds)
    } else if (allPoints.length === 1) {
      map.setCenter(new kakao.maps.LatLng(allPoints[0].lat, allPoints[0].lng))
      map.setLevel(7)
    }
  }, [startPoint, endPoint, waypoints, map])

  return (
    <div className="h-full flex-1">
      <Map
        center={startPoint ?? { lat: 37.566826, lng: 126.9786567 }}
        style={{ width: '100%', height: '100%' }}
        level={8}
        onClick={onMapClick}
        onCreate={setMap}
      >
        {startPoint && <PointMarker position={startPoint} label="출발" />}
        {waypoints.map((waypoint, index) => (
          <PointMarker
            key={index}
            position={{ lat: parseFloat(waypoint.place.y), lng: parseFloat(waypoint.place.x) }}
            label={waypoint.shortAddress}
          />
        ))}
        {endPoint && <PointMarker position={endPoint} label="도착" />}

        {laneData?.map((segmentLanes, segmentIndex) => {
          if (!segmentLanes) {
            const start = segmentIndex === 0 
              ? startPoint 
              : { lat: parseFloat(waypoints[segmentIndex - 1].place.y), lng: parseFloat(waypoints[segmentIndex - 1].place.x) };
            
            const end = segmentIndex >= waypoints.length
              ? endPoint 
              : { lat: parseFloat(waypoints[segmentIndex].place.y), lng: parseFloat(waypoints[segmentIndex].place.x) };

            if (!start || !end) return null;

            return (
              <Polyline
                key={`failed-${segmentIndex}`}
                // [수정] Point[] 타입을 그대로 전달합니다.
                path={[start, end]}
                strokeWeight={5}
                strokeColor={'#FF0000'}
                strokeStyle={'dashed'}
                zIndex={1}
              />
            )
          }

          const selectedLane = segmentLanes[selectedPathIndices[segmentIndex]]
          if (!selectedLane) return null

          // [수정] Point[] 타입을 그대로 전달합니다.
          return (
            <Polyline
              key={segmentIndex}
              path={selectedLane}
              strokeWeight={5}
              strokeColor={'#1E90FF'}
              zIndex={2}
            />
          )
        })}
      </Map>
    </div>
  )
}

export default KakaoMap