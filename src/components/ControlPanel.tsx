// src/components/ControlPanel.tsx
'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useTransitSearch, SelectionMode } from '@/hooks/useTransitSearch'
import { SEARCH_LIMIT } from '@/lib/constants';

import { useApiKeys } from '@/context/apiKeysContext'
import { Loader2 } from 'lucide-react'
import { cities } from '@/lib/cities'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

import { Slider } from '@/components/ui/slider'

type ControlPanelProps = Pick<
  ReturnType<typeof useTransitSearch>,
  'points' | 'uiState' | 'actions'
>

const ControlPanel: React.FC<ControlPanelProps> = ({
  points,
  uiState,
  actions,
}) => {
  const { startPoint, endPoint } = points
  const { clickStep, isLoading, searchCount, selectionMode, numWaypoints } = uiState
  const { handleSearchAndAnalyze, handleReset, setSelectionMode, handleCitySelect, setNumWaypoints } = actions
  const apiKey = useApiKeys()

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">출발지/도착지 선택</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <Button onClick={() => setSelectionMode('map')} variant={selectionMode === 'map' ? 'secondary' : 'outline'}>지도에서 선택</Button>
            <Button onClick={() => setSelectionMode('city')} variant={selectionMode === 'city' ? 'secondary' : 'outline'}>주요 도시에서 선택</Button>
          </div>

          {selectionMode === 'map' && (
            <div>
              <p className="text-sm text-muted-foreground">
                <span
                  className={clickStep === 'start' ? 'font-bold text-primary' : ''}
                >
                  ① 출발지
                </span>
                {' → '}
                <span
                  className={clickStep === 'end' ? 'font-bold text-primary' : ''}
                >
                  ② 도착지
                </span>
              </p>
            </div>
          )}

          {selectionMode === 'city' && (
            <div className="space-y-4">
              <Select onValueChange={(value) => handleCitySelect(value, 'start')}>
                <SelectTrigger>
                  <SelectValue placeholder="출발 도시 선택" />
                </SelectTrigger>
                <SelectContent>
                  {cities.map(city => (
                    <SelectItem key={city.name} value={city.name}>{city.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select onValueChange={(value) => handleCitySelect(value, 'end')}>
                <SelectTrigger>
                  <SelectValue placeholder="도착 도시 선택" />
                </SelectTrigger>
                <SelectContent>
                  {cities.map(city => (
                    <SelectItem key={city.name} value={city.name}>{city.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="mt-4 space-y-1 text-sm">
            <p>
              <strong>출발지:</strong> {startPoint ? '설정됨' : '미설정'}
            </p>
            <p>
              <strong>도착지:</strong> {endPoint ? '설정됨' : '미설정'}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">경유지 설정</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <span>개수:</span>
            <Slider
              defaultValue={[numWaypoints]}
              min={1}
              max={5}
              step={1}
              onValueChange={(value) => setNumWaypoints(value[0])}
            />
            <span>{numWaypoints}</span>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <Button
          onClick={() => handleSearchAndAnalyze(apiKey.odsayApiKey)}
          disabled={isLoading || !startPoint || !endPoint}
          className="w-full"
        >
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isLoading ? '탐색 중...' : '경유 경로 분석'}
        </Button>
        {startPoint && endPoint && (
          <p className="text-center text-xs text-muted-foreground">
            남은 탐색 횟수: {SEARCH_LIMIT - searchCount} / {SEARCH_LIMIT}
          </p>
        )}
        <Button onClick={handleReset} variant="outline" className="w-full">
          초기화
        </Button>
      </div>
    </div>
  )
}

export default ControlPanel
