import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import TaskList, { Task } from '../features/tasks/TaskList';
import { trackMinutesSaved } from '../metrics/northStar';

const TasksScreen: React.FC = () => {
  const { t } = useTranslation();
  const route = useRoute();
  const navigation = useNavigation();
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    // Get tasks from route params or initialize empty array
    const routeTasks = (route.params as any)?.tasks || [];
    setTasks(routeTasks);
  }, [route.params]);

  const handleTaskToggle = async (taskId: string) => {
    setTasks(prevTasks =>
      prevTasks.map(task =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    );
    
    // Track time saved when completing a task
    const task = tasks.find(t => t.id === taskId);
    if (task && !task.completed) {
      await trackMinutesSaved(15, 'task_completion');
    }
  };

  const handleTaskEdit = (task: Task) => {
    Alert.prompt(
      'Editar Tarea',
      'Ingresa el nuevo título de la tarea:',
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('save'),
          onPress: (newTitle) => {
            if (newTitle && newTitle.trim()) {
              setTasks(prevTasks =>
                prevTasks.map(t =>
                  t.id === task.id ? { ...t, title: newTitle.trim() } : t
                )
              );
            }
          },
        },
      ],
      'plain-text',
      task.title
    );
  };

  const handleTaskDelete = (taskId: string) => {
    Alert.alert(
      'Eliminar Tarea',
      '¿Estás seguro de que quieres eliminar esta tarea?',
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: () => {
            setTasks(prevTasks => prevTasks.filter(task => task.id !== taskId));
          },
        },
      ]
    );
  };

  const addSampleTasks = () => {
    const sampleTasks: Task[] = [
      {
        id: '1',
        title: 'Revisar apuntes de matemáticas',
        description: 'Repasar los conceptos de cálculo diferencial',
        priority: 'high',
        dueDate: '2024-01-15',
        completed: false,
      },
      {
        id: '2',
        title: 'Preparar presentación de proyecto',
        description: 'Crear slides para la presentación del proyecto final',
        priority: 'medium',
        dueDate: '2024-01-20',
        completed: false,
      },
      {
        id: '3',
        title: 'Leer capítulo 5 del libro',
        description: 'Leer y hacer resumen del capítulo 5',
        priority: 'low',
        completed: false,
      },
    ];
    
    setTasks(sampleTasks);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('tasksDetected')}</Text>
        <Text style={styles.subtitle}>
          {tasks.length} tareas encontradas
        </Text>
      </View>

      {tasks.length === 0 && (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No hay tareas detectadas aún. Graba un audio para comenzar.
          </Text>
          <Text style={styles.sampleText} onPress={addSampleTasks}>
            O toca aquí para ver tareas de ejemplo
          </Text>
        </View>
      )}

      <TaskList
        tasks={tasks}
        onTaskToggle={handleTaskToggle}
        onTaskEdit={handleTaskEdit}
        onTaskDelete={handleTaskDelete}
      />

      {tasks.length > 0 && (
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Toca una tarea para marcarla como completada
          </Text>
        </View>
      )}
    </View>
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
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 18,
    color: '#CBD5E1',
    textAlign: 'center',
    marginBottom: 16,
  },
  sampleText: {
    fontSize: 16,
    color: '#FFD700',
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  footer: {
    padding: 16,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#CBD5E1',
    textAlign: 'center',
  },
});

export default TasksScreen;
