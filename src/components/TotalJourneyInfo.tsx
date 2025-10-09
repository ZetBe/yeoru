// src/components/TotalJourneyInfo.tsx

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface TotalJourneyInfoProps {
  totalTime: number;
  totalFare: number;
  transferCount: number;
}

const TotalJourneyInfo: React.FC<TotalJourneyInfoProps> = ({ totalTime, totalFare, transferCount }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>총 요약</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">총 소요시간</p>
            <p className="font-bold">{totalTime}분</p>
          </div>
          <div>
            <p className="text-muted-foreground">예상 요금</p>
            <p className="font-bold">{totalFare.toLocaleString()}원</p>
          </div>
          <div>
            <p className="text-muted-foreground">총 환승횟수</p>
            <p className="font-bold">{transferCount}회</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default TotalJourneyInfo;
