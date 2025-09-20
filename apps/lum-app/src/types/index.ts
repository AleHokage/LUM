export interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
  completed: boolean;
}

export interface TranscriptionResult {
  transcription: string;
  confidence: number;
  duration: number;
}

export interface TaskDetectionResult {
  tasks: Task[];
  summary: string;
}

export interface SummaryResult {
  summary: string;
  key_points: string[];
  flashcards: Array<{
    question: string;
    answer: string;
  }>;
}

export interface MetricsData {
  userId: string;
  minutesSaved: number;
  timestamp: Date;
  activity: string;
}

export interface WeeklyMetrics {
  totalMinutesSaved: number;
  sessionsCount: number;
  averageMinutesPerSession: number;
  weekStart: Date;
  weekEnd: Date;
}

export interface UserMetrics {
  userId: string;
  totalMinutesSaved: number;
  totalSessions: number;
  lastActivity: string | null;
  createdAt: string | null;
  weeklyBreakdown: Array<{
    date: string;
    minutesSaved: number;
    sessions: number;
  }>;
  activityBreakdown: Record<string, {
    totalMinutes: number;
    sessions: number;
  }>;
}

export type RootStackParamList = {
  Home: undefined;
  Record: undefined;
  Tasks: { tasks?: Task[] };
  Export: { tasks?: Task[] };
};

export interface AppConfig {
  apiUrl: string;
  mode: 'MOCK' | 'REAL';
  enableWhatsApp: boolean;
  enablePdfExport: boolean;
  enableMetrics: boolean;
}
