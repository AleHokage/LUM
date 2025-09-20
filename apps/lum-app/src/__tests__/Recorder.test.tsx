import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import Recorder from '../features/record/Recorder';

// Mock expo-av
jest.mock('expo-av', () => ({
  Audio: {
    requestPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
    setAudioModeAsync: jest.fn(() => Promise.resolve()),
    Recording: {
      createAsync: jest.fn(() => Promise.resolve({
        recording: {
          stopAndUnloadAsync: jest.fn(() => Promise.resolve()),
          getURI: jest.fn(() => 'mock-audio-uri'),
        },
      })),
      OptionsPresets: {
        HIGH_QUALITY: {},
      },
    },
  },
}));

describe('Recorder Component', () => {
  const mockOnRecordingComplete = jest.fn();
  const mockOnRecordingStart = jest.fn();
  const mockOnRecordingStop = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly', () => {
    const { getByText } = render(
      <Recorder
        onRecordingComplete={mockOnRecordingComplete}
        onRecordingStart={mockOnRecordingStart}
        onRecordingStop={mockOnRecordingStop}
      />
    );

    expect(getByText('Iniciar Grabación')).toBeTruthy();
  });

  it('shows recording state when recording', async () => {
    const { getByText } = render(
      <Recorder
        onRecordingComplete={mockOnRecordingComplete}
        onRecordingStart={mockOnRecordingStart}
        onRecordingStop={mockOnRecordingStop}
      />
    );

    const recordButton = getByText('Iniciar Grabación');
    fireEvent.press(recordButton);

    await waitFor(() => {
      expect(getByText('Grabando...')).toBeTruthy();
    });
  });

  it('calls onRecordingComplete when recording finishes', async () => {
    const { getByText } = render(
      <Recorder
        onRecordingComplete={mockOnRecordingComplete}
        onRecordingStart={mockOnRecordingStart}
        onRecordingStop={mockOnRecordingStop}
      />
    );

    const recordButton = getByText('Iniciar Grabación');
    fireEvent.press(recordButton);

    await waitFor(() => {
      expect(mockOnRecordingComplete).toHaveBeenCalledWith('mock-audio-uri');
    });
  });

  it('shows success state after recording', async () => {
    const { getByText } = render(
      <Recorder
        onRecordingComplete={mockOnRecordingComplete}
        onRecordingStart={mockOnRecordingStart}
        onRecordingStop={mockOnRecordingStop}
      />
    );

    const recordButton = getByText('Iniciar Grabación');
    fireEvent.press(recordButton);

    await waitFor(() => {
      expect(getByText('Éxito')).toBeTruthy();
    });
  });
});
