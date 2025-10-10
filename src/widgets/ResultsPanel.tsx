// src/components/ResultsPanel.tsx

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTransitSearch } from "@/features/useTransitSearch";
import PathDetail from "@/components/PathDetail";
import TotalJourneyInfo from "@/components/TotalJourneyInfo";
import { OdsayPath } from "@/types";
import { AlertTriangle } from "lucide-react";

type ResultsPanelProps = Pick<
  ReturnType<typeof useTransitSearch>,
  "results" | "actions" | "points"
>;

// --- 성공한 경로를 표시하는 카드 ---
const PathCard: React.FC<{
  title: string;
  paths: OdsayPath[];
  selectedIndex: number;
  onSelectPath: (index: number) => void;
}> = ({ title, paths, selectedIndex, onSelectPath }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex flex-wrap gap-2">
          {paths.map((path, index) => (
            <Button
              key={index}
              variant={index === selectedIndex ? "default" : "outline"}
              size="sm"
              onClick={() => onSelectPath(index)}
            >
              경로{index + 1} ({path.info.totalTime}분)
            </Button>
          ))}
        </div>
        {paths[selectedIndex] && <PathDetail path={paths[selectedIndex]} />}
      </CardContent>
    </Card>
  );
};

// --- [추가] 실패한 경로를 표시하는 카드 ---
const FailedPathCard: React.FC<{ title: string }> = ({ title }) => {
  return (
    <Card className="border-l-4 border-red-400 bg-red-50/50">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3 text-red-700">
          <AlertTriangle className="h-6 w-6" />
          <div>
            <p className="font-semibold">
              이 구간의 대중교통 경로를 찾을 수 없습니다.
            </p>
            <p className="text-sm text-gray-600">
              거리가 너무 가깝거나 운행 지역이 아닐 수 있습니다.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

const ResultsPanel: React.FC<ResultsPanelProps> = ({
  results,
  actions,
  points,
}) => {
  const { processedResults, selectedPathIndices } = results;
  const { waypoints } = points;
  const { setSelectedPathIndices } = actions;

  if (!processedResults || !processedResults.pathSegments[0]) return null;

  const pathSegments = processedResults.pathSegments[0];

  const handleSelectPath = (segmentIndex: number, pathIndex: number) => {
    const newSelectedPathIndices = [...selectedPathIndices];
    newSelectedPathIndices[segmentIndex] = pathIndex;
    setSelectedPathIndices(newSelectedPathIndices);
  };

  const getSegmentTitle = (index: number, totalSegments: number) => {
    if (totalSegments === 1 && waypoints.length === 0) {
      return "출발지 → 도착지";
    }
    if (index === 0) {
      return `출발지 → ${waypoints[0]?.shortAddress || "경유지 1"}`;
    } else if (index === totalSegments - 1) {
      return `${
        waypoints[index - 1]?.shortAddress || `경유지 ${index}`
      } → 도착지`;
    } else {
      return `${waypoints[index - 1]?.shortAddress || `경유지 ${index}`} → ${
        waypoints[index]?.shortAddress || `경유지 ${index + 1}`
      }`;
    }
  };

  // --- [수정] null 값을 안전하게 처리하도록 변경 ---
  const calculateTotalInfo = () => {
    let totalTime = 0;
    let totalFare = 0;
    let successfulSegments = 0;

    pathSegments.forEach((segmentPaths, index) => {
      // segmentPaths가 null이 아닌 경우에만 계산 수행
      if (segmentPaths) {
        successfulSegments++;
        const selectedPath = segmentPaths[selectedPathIndices[index]];
        if (selectedPath) {
          totalTime += Number(selectedPath.info.totalTime) || 0;
          totalFare += Number(selectedPath.info.totalPayment) || 0;
        }
      }
    });

    const transferCount = successfulSegments > 0 ? successfulSegments - 1 : 0;

    return { totalTime, totalFare, transferCount };
  };

  const totalInfo = calculateTotalInfo();

  return (
    <div className="mt-6 flex flex-col gap-4">
      <h2 className="text-xl font-bold">탐색 결과</h2>
      <TotalJourneyInfo {...totalInfo} />
      {pathSegments.map((segmentPaths, index) => {
        const title = getSegmentTitle(index, pathSegments.length);

        // --- [수정] 조건부 렌더링 ---
        // segmentPaths 데이터가 있으면 PathCard, 없으면(null) FailedPathCard 렌더링
        return segmentPaths && segmentPaths.length > 0 ? (
          <PathCard
            key={index}
            title={title}
            paths={segmentPaths}
            selectedIndex={selectedPathIndices[index]}
            onSelectPath={(pathIndex) => handleSelectPath(index, pathIndex)}
          />
        ) : (
          <FailedPathCard key={index} title={title} />
        );
      })}
    </div>
  );
};

export default ResultsPanel;
