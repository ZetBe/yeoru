// src/components/SearchForm.tsx

"use client";

import { useState } from 'react';
import { cities } from '../data/majorCities'; // 도시/역/터미널 데이터

// shadcn/ui 컴포넌트들
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

// --- 타입 정의 ---
interface TransportOption {
  from: string;
  to: string;
  duration: number; // 초 단위
  type: "기차" | "고속버스";
}

interface RouteResult {
  path: string[];
  totalDuration: number; // 초 단위
  legs: TransportOption[];
}

// --- Helper Functions (변경 없음) ---

// 1. 조합 생성 함수
function getCombinations<T>(array: T[], size: number): T[][] {
  const result: T[][] = [];
  function combinate(temp: T[], start: number) {
    if (temp.length === size) {
      result.push([...temp]);
      return;
    }
    for (let i = start; i < array.length; i++) {
      temp.push(array[i]);
      combinate(temp, i + 1);
      temp.pop();
    }
  }
  combinate([], 0);
  return result;
}

// 2. ODsay API 공통 fetch 함수
async function odsayFetch(url: string) {
  const API_KEY = process.env.NEXT_PUBLIC_ODSAY_API_KEY;
  const fullUrl = `${url}&apiKey=${encodeURIComponent(API_KEY!)}`;
  
  try {
    const response = await fetch(fullUrl);
    if (!response.ok) {
      console.error("ODsay API 요청 실패:", response.status, await response.text());
      return null;
    }
    return await response.json();
  } catch (error) {
    console.error("ODsay API 호출 중 네트워크 에러:", error);
    return null;
  }
}

// 3. 한 구간(leg)의 최단 소요시간 교통편을 찾는 함수
async function findBestTransportForLeg(originCityName: string, destCityName: string): Promise<TransportOption | null> {
  const origin = cities[originCityName as keyof typeof cities];
  const dest = cities[destCityName as keyof typeof cities];
  if (!origin || !dest) return null;

  let bestOption: TransportOption | null = null;

  const updateBestOption = (newOption: Omit<TransportOption, 'from' | 'to'>, from: string, to: string) => {
    if (!bestOption || newOption.duration < bestOption.duration) {
      bestOption = { ...newOption, from, to };
    }
  };

  // 기차 시간표 조회
  for (const startStation of origin.trainStations) {
    for (const endStation of dest.trainStations) {
      const url = `https://api.odsay.com/v1/api/trainServiceTime?lang=ko&stationID=${startStation.code}&endStationID=${endStation.code}`;
      const data = await odsayFetch(url);
      if (data?.result?.station) {
        const schedule = data.result.station[0];
        updateBestOption({ duration: parseInt(schedule.wasteTime) * 60, type: "기차" }, startStation.name, endStation.name);
      }
    }
  }
  
  // 고속버스 시간표 조회
  for (const startTerminal of origin.busTerminals) {
    for (const endTerminal of dest.busTerminals) {
      const url = `https://api.odsay.com/v1/api/expressServiceTime?lang=ko&startTerminalID=${startTerminal.code}&endTerminalID=${endTerminal.code}`;
      const data = await odsayFetch(url);
      if (data?.result?.station) {
        const schedule = data.result.station[0];
        updateBestOption({ duration: parseInt(schedule.wasteTime) * 60, type: "고속버스" }, startTerminal.name, endTerminal.name);
      }
    }
  }
  return bestOption;
}

// --- Component ---
export function SearchForm() {
  const [originName, setOriginName] = useState("서울");
  const [destinationName, setDestinationName] = useState("부산");
  const [stopoversCount, setStopoversCount] = useState(1);
  const [searchResults, setSearchResults] = useState<RouteResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const cityNames = Object.keys(cities);

  // ==================================================================
  // API 호출을 최소화하도록 수정된 handleSearch 함수
  // ==================================================================
  const handleSearch = async () => {
    setIsLoading(true);
    setSearchResults([]);

    // 1. 경유지 후보 도시 필터링
    const waypointCandidates = cityNames.filter(
      c => c !== originName && c !== destinationName
    );

    // 2. 검색에 필요한 모든 도시 목록 생성
    const allInvolvedCities = [originName, destinationName, ...waypointCandidates];

    // 3. 필요한 모든 "구간(leg)"을 중복 없이 생성 (예: "서울-대전")
    const uniqueLegs = new Set<string>();
    for (const from of allInvolvedCities) {
      for (const to of allInvolvedCities) {
        if (from !== to) {
          uniqueLegs.add(`${from}-${to}`);
        }
      }
    }

    // 4. 모든 unique 구간에 대해 API를 한번씩만 호출하여 결과 캐싱
    const legPromises = Array.from(uniqueLegs).map(async (legKey) => {
      const [from, to] = legKey.split('-');
      const transportOption = await findBestTransportForLeg(from, to);
      return { key: legKey, value: transportOption };
    });

    const settledLegs = await Promise.all(legPromises);
    
    const legDataCache = new Map<string, TransportOption | null>();
    settledLegs.forEach(leg => {
      legDataCache.set(leg.key, leg.value);
    });

    // 5. 경유지 조합 생성 및 캐시된 데이터로 경로 계산
    const waypointCombinations = getCombinations(waypointCandidates, stopoversCount);
    const allPossibleRoutes = waypointCombinations.map(waypoints => 
      [originName, ...waypoints, destinationName]
    );

    const validResults: RouteResult[] = [];
    allPossibleRoutes.forEach(path => {
      let totalDuration = 0;
      const legs: TransportOption[] = [];
      let isPathValid = true;

      for (let i = 0; i < path.length - 1; i++) {
        const legKey = `${path[i]}-${path[i+1]}`;
        const legData = legDataCache.get(legKey);

        if (legData) {
          legs.push(legData);
          totalDuration += legData.duration;
        } else {
          // 이 경로에 대한 데이터가 하나라도 없으면 유효하지 않은 경로
          isPathValid = false;
          break;
        }
      }
      
      if (isPathValid) {
        validResults.push({ path, totalDuration, legs });
      }
    });

    // 6. 총 소요시간 기준으로 결과 정렬
    validResults.sort((a, b) => a.totalDuration - b.totalDuration);

    setSearchResults(validResults);
    setIsLoading(false);
  };
  
  const formatDuration = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    return `${hours > 0 ? `${hours}시간 ` : ''}${minutes}분`;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>경로 검색</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="origin">출발지</Label>
              <Select value={originName} onValueChange={setOriginName}>
                <SelectTrigger id="origin"><SelectValue /></SelectTrigger>
                <SelectContent>{cityNames.map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="destination">도착지</Label>
              <Select value={destinationName} onValueChange={setDestinationName}>
                <SelectTrigger id="destination"><SelectValue /></SelectTrigger>
                <SelectContent>{cityNames.map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="stopovers">경유지 개수</Label>
            <Select value={String(stopoversCount)} onValueChange={(val) => setStopoversCount(Number(val))}>
              <SelectTrigger id="stopovers"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="0">0개 (직행)</SelectItem>
                <SelectItem value="1">1개</SelectItem>
                <SelectItem value="2">2개</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button className="w-full" onClick={handleSearch} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isLoading ? "경로를 찾고 있어요..." : "경로 검색하기"}
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-xl font-bold">검색 결과 ({searchResults.length}개)</h2>
        {isLoading && <div className="text-center p-4">경로를 분석하고 있습니다...</div>}
        {searchResults.map((route, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="text-lg">{route.path.join(' → ')}</CardTitle>
              <p className="text-sm text-muted-foreground">
                총 소요시간: <span className="font-semibold text-primary">{formatDuration(route.totalDuration)}</span>
              </p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {route.legs.map((leg, legIndex) => (
                  <li key={legIndex} className="flex items-center gap-2">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${leg.type === '기차' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}`}>
                      {leg.type}
                    </span>
                    <span>{leg.from} → {leg.to}</span>
                    <span className="ml-auto text-muted-foreground">{formatDuration(leg.duration)}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}