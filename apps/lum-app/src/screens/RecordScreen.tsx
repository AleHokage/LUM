import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import Recorder from '../features/record/Recorder';
import { trackMinutesSaved } from '../metrics/northStar';

const RecordScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcriptionResult, setTranscriptionResult] = useState<string | null>(null);

  const handleRecordingComplete = async (uri: string) => {
    try {
      setIsProcessing(true);
      
      // Call backend to transcribe audio
      const formData = new FormData();
      formData.append('audio', {
        uri: uri,
        type: 'audio/m4a',
        name: 'recording.m4a',
      } as any);

      const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/transcribe`, {
        method: 'POST',
        headers: {
          'Accept-Language': 'es-MX',
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Transcription failed: ${response.status}`);
      }

      const result = await response.json();
      setTranscriptionResult(result.transcription);
      
      // Track time saved (estimate 5 minutes saved per transcription)
      await trackMinutesSaved(5, 'audio_transcription');
      
      Alert.alert(
        t('success'),
        'Audio transcrito exitosamente',
        [
          {
            text: t('cancel'),
            style: 'cancel',
          },
          {
            text: 'Detectar Tareas',
            onPress: () => detectTasks(result.transcription),
          },
        ]
      );

    } catch (error) {
      console.error('Transcription failed:', error);
      Alert.alert(t('error'), 'Error al transcribir el audio');
    } finally {
      setIsProcessing(false);
    }
  };

  const detectTasks = async (transcription: string) => {
    try {
      setIsProcessing(true);
      
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/tasks/detect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept-Language': 'es-MX',
        },
        body: JSON.stringify({
          transcription: transcription,
          locale: 'es-MX',
        }),
      });

      if (!response.ok) {
        throw new Error(`Task detection failed: ${response.status}`);
      }

      const result = await response.json();
      
      // Track time saved (estimate 10 minutes saved per task detection)
      await trackMinutesSaved(10, 'task_detection');
      
      // Navigate to tasks screen with detected tasks
      navigation.navigate('Tasks' as never, { tasks: result.tasks } as never);
      
    } catch (error) {
      console.error('Task detection failed:', error);
      Alert.alert(t('error'), 'Error al detectar tareas');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.instruction}>
          {transcriptionResult 
            ? 'Audio transcrito exitosamente. ¿Quieres detectar tareas?'
            : 'Presiona el micrófono para comenzar a grabar tu clase o conferencia'
          }
        </Text>
        
        <Recorder
          onRecordingComplete={handleRecordingComplete}
          onRecordingStart={() => setIsProcessing(false)}
          onRecordingStop={() => setIsProcessing(false)}
        />
        
        {isProcessing && (
          <View style={styles.processingContainer}>
            <Text style={styles.processingText}>{t('processing')}</Text>
          </View>
        )}
        
        {transcriptionResult && (
          <View style={styles.transcriptionContainer}>
            <Text style={styles.transcriptionTitle}>Transcripción:</Text>
            <Text style={styles.transcriptionText}>{transcriptionResult}</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#172026',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  instruction: {
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
  },
  processingContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#1E293B',
    borderRadius: 12,
  },
  processingText: {
    color: '#FFD700',
    fontSize: 16,
    textAlign: 'center',
  },
  transcriptionContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    maxHeight: 200,
  },
  transcriptionTitle: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  transcriptionText: {
    color: '#CBD5E1',
    fontSize: 14,
    lineHeight: 20,
  },
});

export default RecordScreen;
