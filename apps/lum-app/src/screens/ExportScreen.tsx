import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import PDFButton from '../features/export/PDFButton';
import { Task } from '../features/tasks/TaskList';
import { trackMinutesSaved } from '../metrics/northStar';

const ExportScreen: React.FC = () => {
  const { t } = useTranslation();
  const route = useRoute();
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    // Get tasks from route params or initialize empty array
    const routeTasks = (route.params as any)?.tasks || [];
    setTasks(routeTasks);
  }, [route.params]);

  const handleExportStart = () => {
    console.log('Export started');
  };

  const handleExportComplete = async (pdfPath: string) => {
    console.log('Export completed:', pdfPath);
    // Track time saved (estimate 20 minutes saved per PDF export)
    await trackMinutesSaved(20, 'pdf_export');
  };

  const handleExportError = (error: string) => {
    console.error('Export error:', error);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('exportPDF')}</Text>
        <Text style={styles.subtitle}>
          Exporta tus tareas como PDF o compártelas por WhatsApp
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.tasksPreview}>
          <Text style={styles.previewTitle}>Tareas a exportar:</Text>
          {tasks.length === 0 ? (
            <Text style={styles.noTasksText}>
              No hay tareas para exportar. Ve a la pantalla de tareas para agregar algunas.
            </Text>
          ) : (
            <View style={styles.tasksList}>
              {tasks.map((task, index) => (
                <View key={task.id} style={styles.taskItem}>
                  <Text style={styles.taskNumber}>{index + 1}.</Text>
                  <Text style={styles.taskTitle}>{task.title}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.exportOptions}>
          <Text style={styles.optionsTitle}>Opciones de exportación:</Text>
          
          <View style={styles.optionCard}>
            <Text style={styles.optionTitle}>📄 Exportar a PDF</Text>
            <Text style={styles.optionDescription}>
              Genera un archivo PDF con todas tus tareas organizadas y listas para imprimir o compartir.
            </Text>
          </View>

          <View style={styles.optionCard}>
            <Text style={styles.optionTitle}>📱 Enviar por WhatsApp</Text>
            <Text style={styles.optionDescription}>
              Envía tus tareas directamente por WhatsApp a ti mismo o a tus compañeros de estudio.
            </Text>
          </View>
        </View>

        {tasks.length > 0 && (
          <PDFButton
            tasks={tasks}
            onExportStart={handleExportStart}
            onExportComplete={handleExportComplete}
            onExportError={handleExportError}
          />
        )}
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
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#CBD5E1',
    textAlign: 'center',
  },
  content: {
    padding: 24,
  },
  tasksPreview: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 16,
  },
  noTasksText: {
    fontSize: 16,
    color: '#CBD5E1',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  tasksList: {
    maxHeight: 200,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  taskNumber: {
    fontSize: 16,
    color: '#FFD700',
    fontWeight: 'bold',
    marginRight: 8,
    minWidth: 20,
  },
  taskTitle: {
    fontSize: 16,
    color: '#FFFFFF',
    flex: 1,
  },
  exportOptions: {
    marginBottom: 24,
  },
  optionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 16,
  },
  optionCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  optionDescription: {
    fontSize: 14,
    color: '#CBD5E1',
    lineHeight: 20,
  },
});

export default ExportScreen;
