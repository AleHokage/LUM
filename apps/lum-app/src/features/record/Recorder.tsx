import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Audio } from 'expo-av';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';

interface RecorderProps {
  onRecordingComplete: (uri: string) => void;
  onRecordingStart?: () => void;
  onRecordingStop?: () => void;
}

const Recorder: React.FC<RecorderProps> = ({
  onRecordingComplete,
  onRecordingStart,
  onRecordingStop,
}) => {
  const { t } = useTranslation();
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);

  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('permissionRequired'), t('microphonePermission'));
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(newRecording);
      setIsRecording(true);
      onRecordingStart?.();
    } catch (error) {
      console.error('Failed to start recording', error);
      Alert.alert(t('error'), 'Failed to start recording');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      
      if (uri) {
        setRecordingUri(uri);
        onRecordingComplete(uri);
      }
      
      setRecording(null);
      onRecordingStop?.();
    } catch (error) {
      console.error('Failed to stop recording', error);
      Alert.alert(t('error'), 'Failed to stop recording');
    }
  };

  const resetRecording = () => {
    setRecordingUri(null);
    setIsRecording(false);
    setRecording(null);
  };

  return (
    <View style={styles.container}>
      <View style={styles.recorderContainer}>
        {!recordingUri ? (
          <TouchableOpacity
            style={[styles.recordButton, isRecording && styles.recordingButton]}
            onPress={isRecording ? stopRecording : startRecording}
            accessibilityLabel={isRecording ? t('stopRecording') : t('startRecording')}
            accessibilityRole="button"
          >
            <Ionicons
              name={isRecording ? 'stop' : 'mic'}
              size={40}
              color={isRecording ? '#FF6B6B' : '#FFD700'}
            />
          </TouchableOpacity>
        ) : (
          <View style={styles.recordingComplete}>
            <Ionicons name="checkmark-circle" size={40} color="#4CAF50" />
            <Text style={styles.recordingText}>{t('success')}</Text>
            <TouchableOpacity
              style={styles.resetButton}
              onPress={resetRecording}
              accessibilityLabel={t('retry')}
              accessibilityRole="button"
            >
              <Text style={styles.resetButtonText}>{t('retry')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
      
      <Text style={styles.statusText}>
        {isRecording ? t('recording') : recordingUri ? t('success') : t('startRecording')}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 20,
  },
  recorderContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#172026',
    borderWidth: 3,
    borderColor: '#FFD700',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  recordingButton: {
    backgroundColor: '#FF6B6B',
    borderColor: '#FF6B6B',
  },
  recordingComplete: {
    alignItems: 'center',
  },
  recordingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 10,
  },
  resetButton: {
    backgroundColor: '#FFD700',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 10,
  },
  resetButtonText: {
    color: '#172026',
    fontWeight: 'bold',
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default Recorder;
