export interface UserProfile {
  uid: string;
  nickname: string;
  level: number;
  points: number;
  currentMood?: string;
  aiType?: '공감형 AI' | '해결형 AI' | '활발형 AI' | '차분형 AI' | '혼합형 AI';
  createdAt: string;
  lastCheckIn?: string;
}

export type PetType = 'dog' | 'cat' | 'rabbit' | 'hamster';

export interface Pet {
  id: string;
  userId: string;
  type: PetType;
  name: string;
  level: number;
  happiness: number;
  hunger: number;
  cleanliness: number;
  lastActionAt: string;
}

export interface DiaryEntry {
  id: string;
  userId: string;
  date: string;
  moodEmoji: string;
  moodText: string;
  content: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'model';
  content: string;
  createdAt: string;
}

export type ViewType = 'home' | 'chat' | 'diary' | 'pet' | 'counsel' | 'mypage' | 'test' | 'test-result';
