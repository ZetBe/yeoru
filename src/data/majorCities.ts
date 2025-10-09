// src/data/majorCities.js

// ODsay API에서 사용하는 주요 기차역 및 버스 터미널 코드입니다.
// 기차역 코드: https://lab.odsay.com/guide/releaseReference#trainStations
// 버스 터미널 코드: https://lab.odsay.com/guide/releaseReference#expressBusTerminals (Express)
//                https://lab.odsay.com/guide/releaseReference#intercityBusTerminals (Intercity)
export const cities = {
  "서울": {
    trainStations: [
      { name: "서울역", code: "0551" }, // KTX, 새마을, 무궁화
      { name: "용산역", code: "0550" }, // KTX, ITX-청춘, 새마을, 무궁화
      { name: "청량리역", code: "0543" }, // KTX, ITX-청춘, 새마을, 무궁화
    ],
    busTerminals: [
      { name: "서울고속버스터미널", code: "340" },
      { name: "센트럴시티터미널", code: "341" },
      { name: "동서울종합터미널", code: "030" },
    ],
  },
  "대전": {
    trainStations: [
      { name: "대전역", code: "0502" },
      { name: "서대전역", code: "0501" },
    ],
    busTerminals: [
      { name: "대전복합터미널", code: "350" },
    ],
  },
  "대구": {
    trainStations: [
      { name: "동대구역", code: "0030" },
    ],
    busTerminals: [
      { name: "동대구터미널", code: "450" },
    ],
  },
  "부산": {
    trainStations: [
      { name: "부산역", code: "0020" },
    ],
    busTerminals: [
      { name: "부산종합버스터미널", code: "700" },
    ],
  },
  "광주": {
    trainStations: [
      { name: "광주송정역", code: "0513" },
    ],
    busTerminals: [
      { name: "광주종합버스터미널", code: "500" },
    ],
  },
  // 필요에 따라 다른 도시 정보를 추가합니다.
};