import { create } from 'zustand';
import { Task, TranscriptionResult, TaskDetectionResult } from '../types';

interface AppState {
  // Audio recording state
  isRecording: boolean;
  recordingUri: string | null;
  transcription: string | null;
  
  // Tasks state
  tasks: Task[];
  selectedTasks: Task[];
  
  // UI state
  isLoading: boolean;
  error: string | null;
  
  // Actions
  setRecording: (isRecording: boolean) => void;
  setRecordingUri: (uri: string | null) => void;
  setTranscription: (transcription: string | null) => void;
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  deleteTask: (taskId: string) => void;
  toggleTask: (taskId: string) => void;
  setSelectedTasks: (tasks: Task[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearAll: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Initial state
  isRecording: false,
  recordingUri: null,
  transcription: null,
  tasks: [],
  selectedTasks: [],
  isLoading: false,
  error: null,

  // Actions
  setRecording: (isRecording) => set({ isRecording }),
  
  setRecordingUri: (recordingUri) => set({ recordingUri }),
  
  setTranscription: (transcription) => set({ transcription }),
  
  setTasks: (tasks) => set({ tasks }),
  
  addTask: (task) => set((state) => ({ 
    tasks: [...state.tasks, task] 
  })),
  
  updateTask: (taskId, updates) => set((state) => ({
    tasks: state.tasks.map(task =>
      task.id === taskId ? { ...task, ...updates } : task
    )
  })),
  
  deleteTask: (taskId) => set((state) => ({
    tasks: state.tasks.filter(task => task.id !== taskId)
  })),
  
  toggleTask: (taskId) => set((state) => ({
    tasks: state.tasks.map(task =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    )
  })),
  
  setSelectedTasks: (selectedTasks) => set({ selectedTasks }),
  
  setLoading: (isLoading) => set({ isLoading }),
  
  setError: (error) => set({ error }),
  
  clearAll: () => set({
    isRecording: false,
    recordingUri: null,
    transcription: null,
    tasks: [],
    selectedTasks: [],
    isLoading: false,
    error: null,
  }),
}));
