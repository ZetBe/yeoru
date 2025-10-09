// src/components/PathDetail.tsx

import { OdsayPath, SubPath } from '@/types'
import React from 'react'

const SubPathItem: React.FC<{ subPath: SubPath }> = ({ subPath }) => {
  const {
    trafficType,
    sectionTime,
    distance,
    lane,
    stationCount,
    startName,
    endName,
    trainType,
  } = subPath

  const icon = { 1: '🚇', 2: '🚌', 3: '🚶‍♂️', 4: '🚆', 5: '🚍', 6: '🚍' }[trafficType]

  const description = () => {
    switch (trafficType) {
      case 1: // 지하철
        return (
          <>
            <p className="font-bold">{lane?.[0]?.name} 탑승</p>
            <p className="text-xs text-muted-foreground">
              ({sectionTime}분)
            </p>
            <p className="text-xs text-muted-foreground">
              {startName} → {endName}
            </p>
          </>
        )
      case 2: // 버스
      case 5: // 고속버스
      case 6: // 시외버스
        return (
          <>
            <p className="font-bold">버스 탑승</p>
            <p className="text-xs text-muted-foreground">
             ({sectionTime}분)
            </p>
            <p className="text-xs text-muted-foreground">
              {startName} → {endName}
            </p>
          </>
        )
      case 3: // 도보
        return (
          <p>
            도보 {sectionTime}분 ({distance}m 이동)
          </p>
        )
      case 4: // 기차
        const trainName = {
          1: 'KTX',
          2: '새마을',
          3: '무궁화',
          4: '누리로',
          5: '통근',
          6: 'ITX',
          7: 'ITX-청춘',
          8: 'SRT',
        }[trainType || 0] || '기차';
        return (
          <>
            <p className="font-bold">{trainName} 탑승</p>
            <p className="text-xs text-muted-foreground">
              ({sectionTime}분)
            </p>
            <p className="text-xs text-muted-foreground">
              {startName} → {endName}
            </p>
          </>
        )
      default:
        return null
    }
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <span>{icon}</span>
      <div>{description()}</div>
    </div>
  )
}

const PathDetail: React.FC<{ path: OdsayPath }> = ({ path }) => {
  return (
    <div className="mt-4 space-y-2">
      {path.subPath.map((sub, index) => (
        <React.Fragment key={index}>
          {index > 0 && (
            <div className="ml-3 h-4 border-l-2 border-dotted border-border"></div>
          )}
          <SubPathItem subPath={sub} />
        </React.Fragment>
      ))}
    </div>
  )
}

export default PathDetail
