import AsyncStorage from '@react-native-async-storage/async-storage';

interface TimeTrackingData {
  userId: string;
  minutesSaved: number;
  timestamp: Date;
  activity: string;
}

interface WeeklyMetrics {
  totalMinutesSaved: number;
  sessionsCount: number;
  averageMinutesPerSession: number;
  weekStart: Date;
  weekEnd: Date;
}

const STORAGE_KEY = 'lum_metrics';
const USER_ID_KEY = 'lum_user_id';

export class MetricsTracker {
  private static instance: MetricsTracker;
  private userId: string | null = null;

  private constructor() {}

  public static getInstance(): MetricsTracker {
    if (!MetricsTracker.instance) {
      MetricsTracker.instance = new MetricsTracker();
    }
    return MetricsTracker.instance;
  }

  public async initialize(): Promise<void> {
    try {
      const storedUserId = await AsyncStorage.getItem(USER_ID_KEY);
      if (storedUserId) {
        this.userId = storedUserId;
      } else {
        // Generate a unique user ID
        this.userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await AsyncStorage.setItem(USER_ID_KEY, this.userId);
      }
    } catch (error) {
      console.error('Failed to initialize metrics tracker:', error);
    }
  }

  public async trackMinutesSaved(minutes: number, activity: string): Promise<void> {
    if (!this.userId) {
      await this.initialize();
    }

    const trackingData: TimeTrackingData = {
      userId: this.userId!,
      minutesSaved: minutes,
      timestamp: new Date(),
      activity,
    };

    try {
      // Store locally
      const existingData = await this.getStoredMetrics();
      existingData.push(trackingData);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(existingData));

      // Send to backend (if available)
      await this.sendToBackend(trackingData);

      console.log(`Tracked ${minutes} minutes saved for activity: ${activity}`);
    } catch (error) {
      console.error('Failed to track minutes saved:', error);
    }
  }

  public async getWeeklyMinutesSaved(): Promise<WeeklyMetrics> {
    try {
      const allData = await this.getStoredMetrics();
      const now = new Date();
      const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
      const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);

      const weeklyData = allData.filter(data => {
        const dataDate = new Date(data.timestamp);
        return dataDate >= weekStart && dataDate < weekEnd;
      });

      const totalMinutesSaved = weeklyData.reduce((sum, data) => sum + data.minutesSaved, 0);
      const sessionsCount = weeklyData.length;
      const averageMinutesPerSession = sessionsCount > 0 ? totalMinutesSaved / sessionsCount : 0;

      return {
        totalMinutesSaved,
        sessionsCount,
        averageMinutesPerSession,
        weekStart,
        weekEnd,
      };
    } catch (error) {
      console.error('Failed to get weekly metrics:', error);
      return {
        totalMinutesSaved: 0,
        sessionsCount: 0,
        averageMinutesPerSession: 0,
        weekStart: new Date(),
        weekEnd: new Date(),
      };
    }
  }

  public async getTotalMinutesSaved(): Promise<number> {
    try {
      const allData = await this.getStoredMetrics();
      return allData.reduce((sum, data) => sum + data.minutesSaved, 0);
    } catch (error) {
      console.error('Failed to get total minutes saved:', error);
      return 0;
    }
  }

  public async getActivityBreakdown(): Promise<Record<string, number>> {
    try {
      const allData = await this.getStoredMetrics();
      const breakdown: Record<string, number> = {};

      allData.forEach(data => {
        if (breakdown[data.activity]) {
          breakdown[data.activity] += data.minutesSaved;
        } else {
          breakdown[data.activity] = data.minutesSaved;
        }
      });

      return breakdown;
    } catch (error) {
      console.error('Failed to get activity breakdown:', error);
      return {};
    }
  }

  private async getStoredMetrics(): Promise<TimeTrackingData[]> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp),
        }));
      }
      return [];
    } catch (error) {
      console.error('Failed to get stored metrics:', error);
      return [];
    }
  }

  private async sendToBackend(data: TimeTrackingData): Promise<void> {
    try {
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      if (!apiUrl) {
        console.log('No API URL configured, skipping backend sync');
        return;
      }

      await fetch(`${apiUrl}/metrics/track`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
    } catch (error) {
      console.error('Failed to send metrics to backend:', error);
      // Don't throw error - metrics should work offline
    }
  }

  public async clearAllMetrics(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      await AsyncStorage.removeItem(USER_ID_KEY);
      this.userId = null;
    } catch (error) {
      console.error('Failed to clear metrics:', error);
    }
  }
}

// Export singleton instance
export const metricsTracker = MetricsTracker.getInstance();

// Helper functions for easy usage
export const trackMinutesSaved = (minutes: number, activity: string): Promise<void> => {
  return metricsTracker.trackMinutesSaved(minutes, activity);
};

export const getWeeklyMinutesSaved = (): Promise<WeeklyMetrics> => {
  return metricsTracker.getWeeklyMinutesSaved();
};

export const getTotalMinutesSaved = (): Promise<number> => {
  return metricsTracker.getTotalMinutesSaved();
};
