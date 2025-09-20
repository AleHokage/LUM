import { TranscriptionResult, TaskDetectionResult, SummaryResult } from '../types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const defaultHeaders = {
      'Content-Type': 'application/json',
      'Accept-Language': 'es-MX',
    };

    const config: RequestInit = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  async transcribeAudio(audioUri: string): Promise<TranscriptionResult> {
    const formData = new FormData();
    formData.append('audio', {
      uri: audioUri,
      type: 'audio/m4a',
      name: 'recording.m4a',
    } as any);

    return this.request<TranscriptionResult>('/transcribe', {
      method: 'POST',
      headers: {
        'Accept-Language': 'es-MX',
      },
      body: formData,
    });
  }

  async detectTasks(transcription: string): Promise<TaskDetectionResult> {
    return this.request<TaskDetectionResult>('/tasks/detect', {
      method: 'POST',
      body: JSON.stringify({
        transcription,
        locale: 'es-MX',
      }),
    });
  }

  async generateSummary(text: string): Promise<SummaryResult> {
    return this.request<SummaryResult>('/summarize', {
      method: 'POST',
      body: JSON.stringify({
        text,
        locale: 'es-MX',
      }),
    });
  }

  async exportToPdf(tasks: any[]): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/export/pdf`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept-Language': 'es-MX',
      },
      body: JSON.stringify({
        tasks,
        locale: 'es-MX',
      }),
    });

    if (!response.ok) {
      throw new Error(`PDF export failed: ${response.status}`);
    }

    return response.blob();
  }

  async sendViaWhatsApp(tasks: any[], message: string): Promise<{ status: string; message_id?: string }> {
    return this.request<{ status: string; message_id?: string }>('/send/whatsapp', {
      method: 'POST',
      body: JSON.stringify({
        tasks,
        message,
      }),
    });
  }

  async trackMetrics(userId: string, minutesSaved: number, activity: string): Promise<void> {
    return this.request<void>('/metrics/track', {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        minutes_saved: minutesSaved,
        timestamp: new Date().toISOString(),
        activity,
      }),
    });
  }

  async getUserMetrics(userId: string): Promise<any> {
    return this.request<any>(`/metrics/summary/${userId}`);
  }
}

export const apiClient = new ApiClient();
export default apiClient;
