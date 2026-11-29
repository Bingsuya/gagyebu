import type { AppState, Category } from './types'

/** 직접 정한 카테고리 (2026년 1월 체크리스트 + 하반기 조정 반영) */
export const DEFAULT_CATEGORIES: Category[] = [
  // 변동 지출
  { id: 'food', name: '식비', kind: 'expense', desc: '외식, 배달, 카페, 편의점, 친구·동생과 밥', reducible: false },
  { id: 'transport', name: '교통비', kind: 'expense', desc: '대중교통, 택시, 기차/버스' },
  { id: 'living', name: '생활비', kind: 'expense', desc: '생필품, 화장품, 잡화' },
  { id: 'shopping', name: '쇼핑', kind: 'expense', desc: '옷, 신발' },
  { id: 'beauty', name: '꾸밈비', kind: 'expense', desc: '미용실 등 외모관리' },
  { id: 'culture', name: '문화', kind: 'expense', desc: '공연, 전시, 영화', reducible: false },
  { id: 'leisure', name: '여가', kind: 'expense', desc: '친구들과 술모임·카페, 사회생활', reducible: true },
  { id: 'growth', name: '자기계발', kind: 'expense', desc: '책, 강의, 스터디, 생산성 도구' },
  { id: 'health-care', name: '건강-챙기기', kind: 'expense', desc: '영양제, 건강관리' },
  { id: 'health-sick', name: '건강-아픔', kind: 'expense', desc: '병원, 약 (천식/ADHD)' },
  { id: 'health-workout', name: '건강-운동', kind: 'expense', desc: '운동, PT, 헬스' },
  { id: 'gift', name: '경조·선물', kind: 'expense', desc: '생일, 명절, 감사선물' },
  { id: 'travel-kr', name: '여행-국내', kind: 'expense', desc: '국내 여행경비' },
  { id: 'travel-abroad', name: '여행-해외', kind: 'expense', desc: '해외 여행경비' },
  { id: 'etc', name: '기타', kind: 'expense', desc: '어디에도 안 들어가는 지출' },
  // 저축·투자
  { id: 'save-deposit', name: '적금', kind: 'saving', desc: '적금, 예금' },
  { id: 'save-housing', name: '청약', kind: 'saving' },
  { id: 'save-stock', name: '주식/ETF', kind: 'saving', desc: '미국 주식, ETF' },
  { id: 'save-emergency', name: '비상금', kind: 'saving' },
  // 수입
  { id: 'inc-salary', name: '월급', kind: 'income' },
  { id: 'inc-bonus', name: '상여·부수입', kind: 'income' },
  { id: 'inc-refund', name: '환급·이자', kind: 'income', desc: '환불, 이자, 캐시백' },
  { id: 'inc-etc', name: '기타수입', kind: 'income' },
]

export function initialState(): AppState {
  return {
    version: 1,
    categories: DEFAULT_CATEGORIES,
    entries: [],
    plans: {},
    legacy: {},
    halfReviews: {},
    goals: {},
    settings: { savingRate: 0.3, salaryCategoryId: 'inc-salary' },
  }
}
