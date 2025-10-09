import { useState, useEffect } from 'react';
import type { Point, ClickStep, ProcessedResult, Place, Waypoint } from '@/types';
import { fetchOdsayPath, fetchLane } from '@/lib/odsayApi';
import { getDistance } from '@/lib/utils';
import { cities } from '@/shared/data/cities';
import { SEARCH_LIMIT } from '@/lib/constants';
import { findWaypoints } from '@/shared/lib/waypointFinder';

export type SelectionMode = 'map' | 'city';

export const useTransitSearch = () => {
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  const [waypoints, setWaypoints] = useState<Waypoint[]>([]);
  const [endPoint, setEndPoint] = useState<Point | null>(null);
  const [clickStep, setClickStep] = useState<ClickStep>('start');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [processedResults, setProcessedResults] = useState<ProcessedResult | null>(null);
  const [selectedPathIndices, setSelectedPathIndices] = useState<number[]>([]);
  const [searchCount, setSearchCount] = useState(0);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('map');
  const [numWaypoints, setNumWaypoints] = useState(1);
  const [laneData, setLaneData] = useState<Point[][][] | null>(null);

  useEffect(() => {
    console.log('Waypoints updated:', waypoints);
  }, [waypoints]);

  const handleMapClick = (_: kakao.maps.Map, mouseEvent: kakao.maps.event.MouseEvent) => {
    if (selectionMode !== 'map' || clickStep === 'done') return;

    const newPoint: Point = {
      lat: mouseEvent.latLng.getLat(),
      lng: mouseEvent.latLng.getLng(),
    };

    if (clickStep === 'start') {
      setStartPoint(newPoint);
      setWaypoints([]);
      setEndPoint(null);
      setProcessedResults(null);
      setClickStep('end');
      setSearchCount(0);
    } else if (clickStep === 'end') {
      setEndPoint(newPoint);
      setClickStep('done');
    }
  };

  const handleCitySelect = (cityString: string, type: 'start' | 'end') => {
    const city = cities.find(c => c.name === cityString);
    if (!city) return;

    const newPoint: Point = {
      lat: city.latitude,
      lng: city.longitude,
    };

    if (type === 'start') {
      setStartPoint(newPoint);
      setWaypoints([]);
      setEndPoint(null);
      setProcessedResults(null);
      setSearchCount(0);
    } else {
      setEndPoint(newPoint);
    }
  };

  const resetSearchState = () => {
    setIsLoading(true);
    setProcessedResults(null);
    setWaypoints([]);
    setLaneData(null);
  };

  const fetchPathAndLaneData = async (points: (Point | Place)[], apiKey: string) => {
    const pathPromises = [];
    for (let i = 0; i < points.length - 1; i++) {
      const start = points[i];
      const end = points[i + 1];

      const startLat = 'lat' in start ? start.lat : parseFloat(start.y);
      const startLng = 'lng' in start ? start.lng : parseFloat(start.x);
      const endLat = 'lat' in end ? end.lat : parseFloat(end.y);
      const endLng = 'lng' in end ? end.lng : parseFloat(end.x);

        // ==================================================================
    //           [핵심 로직] 거리에 따라 SearchType 동적 설정
    // ==================================================================
    const distanceInMeters = getDistance({ lat: startLat, lng: startLng }, { lat: endLat, lng: endLng });
    const DISTANCE_THRESHOLD_KM = 40; // 40km 이상이면 '도시 외 이동'으로 간주

    // 거리가 임계값보다 멀면 '도시 외(1)', 가까우면 '모두(2 또는 파라미터 생략)' 검색
    const searchType = distanceInMeters > DISTANCE_THRESHOLD_KM * 1000 ? '1' : '2';

    console.log(`Segment ${i}: Distance=${(distanceInMeters/1000).toFixed(1)}km, SearchType=${searchType}`);
    // ==================================================================


      pathPromises.push(
        fetchOdsayPath({
          SX: startLng.toString(),
          SY: startLat.toString(),
          EX: endLng.toString(),
          EY: endLat.toString(),
          SearchType: searchType, // 동적으로 계산된 SearchType 적용
          apiKey: apiKey,
        })
      );
    }

    const pathResults = await Promise.all(pathPromises);
    // [수정] 실패한 결과를 null로 포함하는 pathSegments 배열 생성
    const pathSegments = pathResults.map(result => {
        const path = result.result?.path;
        // 경로가 존재하고, 비어있지 않으면 path를, 아니면 null을 반환
        return (path && path.length > 0) ? path : null;
    });

    // [수정] 실패 여부와 관계없이 상태 업데이트
    setProcessedResults({ pathSegments: [pathSegments] });
    setSelectedPathIndices(new Array(pathSegments.length).fill(0));

    // Lane(경로좌표) 데이터도 실패한 구간은 null로 처리
    const allLanePromises = pathSegments.map(segment => {
        // segment가 null이면 애초에 lane 요청을 보내지 않음
        if (!segment) return Promise.resolve(null);
        return Promise.all(segment.map(path => fetchLane(path.info.mapObj, apiKey)));
    });

    const allLaneResults = await Promise.all(allLanePromises);
    const allLaneCoords = allLaneResults.map(segmentLanes => {
        if (!segmentLanes) return null; // 실패한 구간은 여기서도 null
        return segmentLanes.map(laneResult => laneResult.result?.lane.map(point => ({ lat: point.y, lng: point.x })) ?? []);
    });
    
    setLaneData(allLaneCoords);
  };

  const handleSearchAndAnalyze = async (apiKey: string): Promise<void> => {
    if (searchCount >= SEARCH_LIMIT) {
      alert(`경유지 탐색은 출발-도착지마다 ${SEARCH_LIMIT}번까지만 가능합니다.\n다른 지점을 선택하시거나 초기화 후 다시 시도해주세요.`);
      return;
    }
    if (!startPoint || !endPoint) {
      alert('출발지와 도착지를 모두 설정해주세요.');
      return;
    }

    setSearchCount(prevCount => prevCount + 1);
    resetSearchState();

    try {
      const totalDistance = getDistance(startPoint, endPoint);
      const baseRadius = totalDistance / (numWaypoints + 1);
      const searchRadius = Math.max(1000, Math.min(3000, baseRadius / 2));

      
       // ================= [로그 추가] =================
    console.log('---[Search Initiated]---');
    console.log('Start Point:', startPoint);
    console.log('End Point:', endPoint);
    console.log('Requesting Waypoints:', numWaypoints);
    console.log('Calculated Search Radius:', searchRadius);
    // =============================================

    const foundWaypoints = await findWaypoints(startPoint, endPoint, numWaypoints, searchRadius);
    
    // ================= [로그 추가] =================
    console.log(`---[Search Complete]---`);
    console.log(`Found ${foundWaypoints.length} out of ${numWaypoints} waypoints.`);
    console.log('Found Waypoints List:', foundWaypoints);
    // =============================================

      if (foundWaypoints.length < numWaypoints) {
        alert('모든 경유지를 찾지 못했습니다. 일부 경유지만 표시됩니다.');
      }
      
      setWaypoints(foundWaypoints);

      const allPoints: (Point | Place)[] = [startPoint, ...foundWaypoints.map(w => w.place), endPoint];
      await fetchPathAndLaneData(allPoints, apiKey);

    } catch (error) {
      alert('길찾기 정보를 가져오는 데 실패했습니다.');
      console.error(error);
    } finally {
      setIsLoading(false);
      setClickStep('done');
    }
  };

  const handleReset = (): void => {
    setStartPoint(null);
    setWaypoints([]);
    setEndPoint(null);
    setProcessedResults(null);
    setLaneData(null);
    setClickStep('start');
    setSelectedPathIndices([]);
    setSearchCount(0);
  };

  return {
    points: { startPoint, waypoints, endPoint },
    uiState: {
      clickStep,
      isLoading,
      searchCount,
      selectionMode,
      numWaypoints,
    },
    results: {
      processedResults,
      selectedPathIndices,
      laneData,
    },
    actions: {
      handleMapClick,
      handleSearchAndAnalyze,
      handleReset,
      setSelectedPathIndices,
      setSelectionMode,
      handleCitySelect,
      setNumWaypoints,
    },
  };
};
