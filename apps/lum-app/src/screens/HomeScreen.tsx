import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { metricsTracker } from '../metrics/northStar';

const HomeScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [totalMinutesSaved, setTotalMinutesSaved] = useState(0);
  const [weeklyMetrics, setWeeklyMetrics] = useState({
    totalMinutesSaved: 0,
    sessionsCount: 0,
    averageMinutesPerSession: 0,
  });

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    try {
      const total = await metricsTracker.getTotalMinutesSaved();
      const weekly = await metricsTracker.getWeeklyMinutesSaved();
      setTotalMinutesSaved(total);
      setWeeklyMetrics(weekly);
    } catch (error) {
      console.error('Failed to load metrics:', error);
    }
  };

  const handleRecordPress = () => {
    navigation.navigate('Record' as never);
  };

  const handleTasksPress = () => {
    navigation.navigate('Tasks' as never);
  };

  const handleExportPress = () => {
    navigation.navigate('Export' as never);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('welcome')}</Text>
        <Text style={styles.subtitle}>{t('subtitle')}</Text>
      </View>

      <View style={styles.metricsContainer}>
        <View style={styles.metricCard}>
          <Ionicons name="time-outline" size={32} color="#FFD700" />
          <Text style={styles.metricValue}>{totalMinutesSaved}</Text>
          <Text style={styles.metricLabel}>{t('minutesSaved')}</Text>
        </View>
        
        <View style={styles.metricCard}>
          <Ionicons name="calendar-outline" size={32} color="#FFD700" />
          <Text style={styles.metricValue}>{weeklyMetrics.sessionsCount}</Text>
          <Text style={styles.metricLabel}>Sesiones esta semana</Text>
        </View>
      </View>

      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleRecordPress}
          accessibilityLabel={t('recordAudio')}
          accessibilityRole="button"
        >
          <View style={styles.actionIcon}>
            <Ionicons name="mic" size={32} color="#172026" />
          </View>
          <Text style={styles.actionText}>{t('recordAudio')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleTasksPress}
          accessibilityLabel={t('tasksDetected')}
          accessibilityRole="button"
        >
          <View style={styles.actionIcon}>
            <Ionicons name="list" size={32} color="#172026" />
          </View>
          <Text style={styles.actionText}>{t('tasksDetected')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleExportPress}
          accessibilityLabel={t('exportPDF')}
          accessibilityRole="button"
        >
          <View style={styles.actionIcon}>
            <Ionicons name="document-text" size={32} color="#172026" />
          </View>
          <Text style={styles.actionText}>{t('exportPDF')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.featuresContainer}>
        <Text style={styles.featuresTitle}>Características</Text>
        <View style={styles.featureItem}>
          <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
          <Text style={styles.featureText}>Transcripción automática con IA</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
          <Text style={styles.featureText}>Detección inteligente de tareas</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
          <Text style={styles.featureText}>Generación de flashcards</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
          <Text style={styles.featureText}>Exportación a PDF</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
          <Text style={styles.featureText}>Envío por WhatsApp</Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#172026',
  },
  header: {
    padding: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#CBD5E1',
    textAlign: 'center',
  },
  metricsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  metricCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    minWidth: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 8,
  },
  metricLabel: {
    fontSize: 12,
    color: '#CBD5E1',
    textAlign: 'center',
    marginTop: 4,
  },
  actionsContainer: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  actionButton: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionIcon: {
    backgroundColor: '#FFD700',
    borderRadius: 12,
    padding: 12,
    marginRight: 16,
  },
  actionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    flex: 1,
  },
  featuresContainer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  featuresTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    fontSize: 16,
    color: '#CBD5E1',
    marginLeft: 12,
  },
});

export default HomeScreen;
