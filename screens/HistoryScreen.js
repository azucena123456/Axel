// Axel/screens/HistoryScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert, Platform } from 'react-native'; // Importar Platform
import { useFocusEffect } from '@react-navigation/native';
import { getAuth } from 'firebase/auth';
import { getTasks, deleteTask } from '../services/taskService';
import CustomButton from '../components/CustomButton';
import { cancelNotification } from '../services/notificationService'; // Importar para cancelar notificaciones al eliminar

// Colores para la interfaz
const Colors = {
  primary: '#4A90E2', // Azul fuerte
  secondary: '#87CEEB', // Azul cielo
  background: '#E0F2F7', // Azul muy claro
  text: '#333333',
  lightText: '#FFFFFF',
  success: '#6CB4EE', // Azul para completado
  danger: '#FF6347', // Rojo para eliminar
};

/**
 * Pantalla de historial de tareas.
 * Muestra todas las tareas que han sido marcadas como completadas.
 */
const HistoryScreen = ({ navigation }) => {
  const [completedTasks, setCompletedTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const auth = getAuth();
  const userId = auth.currentUser?.uid;

  // Función para cargar las tareas completadas desde Firestore
  const loadCompletedTasks = async () => {
    if (!userId) {
      console.log("Usuario no autenticado, no se pueden cargar tareas.");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const fetchedTasks = await getTasks(userId);
      // Filtrar solo tareas completadas y ordenarlas por fecha de creación (más reciente primero)
      setCompletedTasks(fetchedTasks.filter(task => task.completed).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (error) {
      console.error("Error al cargar el historial de tareas:", error);
      Alert.alert("Error", "No se pudo cargar el historial de tareas.");
    } finally {
      setLoading(false);
    }
  };

  // Cargar tareas completadas cada vez que la pantalla está en foco
  useFocusEffect(
    useCallback(() => {
      loadCompletedTasks();
      return () => {};
    }, [userId])
  );

  /**
   * Elimina una tarea del historial.
   * @param {string} taskId - ID de la tarea a eliminar.
   * @param {string} description - Descripción de la tarea para la alerta.
   * @param {string} notificationId - ID de la notificación asociada para cancelar.
   */
  const handleDeleteTask = (taskId, description, notificationId) => {
    if (!userId) return;
    Alert.alert(
      "Confirmar Eliminación",
      `¿Estás seguro de que quieres eliminar "${description}" del historial?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          onPress: async () => {
            try {
              await deleteTask(userId, taskId);
              if (Platform.OS !== 'web' && notificationId) { // Solo cancelar notificación en móvil
                await cancelNotification(notificationId);
              }
              Alert.alert("Éxito", "Tarea eliminada del historial.");
              loadCompletedTasks(); // Recargar el historial
            } catch (error) {
              console.error("Error al eliminar tarea del historial:", error);
              Alert.alert("Error", "No se pudo eliminar la tarea.");
            }
          },
          style: "destructive",
        },
      ]
    );
  };

  /**
   * Renderiza cada elemento de la lista de tareas completadas.
   * @param {object} item - La tarea completada a renderizar.
   */
  const renderTaskItem = ({ item }) => (
    <View style={styles.taskItem}>
      <View style={styles.taskContent}>
        <Text style={styles.taskDescription}>{item.description}</Text>
        {item.reminderTime && (
          <Text style={styles.taskTime}>
            Completada: {new Date(item.createdAt).toLocaleDateString('es-ES', {
              hour: '2-digit',
              minute: '2-digit',
              day: '2-digit',
              month: '2-digit',
            })}
          </Text>
        )}
      </View>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteTask(item.id, item.description, item.notificationId)}
      >
        <Text style={styles.deleteButtonText}>🗑️</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Historial de Tareas Completadas</Text>
      {loading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={styles.loadingList} />
      ) : completedTasks.length === 0 ? (
        <Text style={styles.emptyListText}>No hay tareas completadas aún.</Text>
      ) : (
        <FlatList
          data={completedTasks}
          renderItem={renderTaskItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.taskList}
        />
      )}
      <CustomButton
        title="Volver a Inicio"
        onPress={() => navigation.goBack()}
        style={styles.backButton}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 20,
    textAlign: 'center',
  },
  loadingList: {
    marginTop: 50,
  },
  emptyListText: {
    fontSize: 18,
    color: Colors.text,
    textAlign: 'center',
    marginTop: 30,
    paddingHorizontal: 20,
  },
  taskList: {
    paddingBottom: 20,
  },
  taskItem: {
    flexDirection: 'row',
    backgroundColor: Colors.lightText,
    padding: 15,
    borderRadius: 10,
    marginVertical: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  taskContent: {
    flex: 1,
    marginRight: 10,
  },
  taskDescription: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
  },
  taskTime: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  deleteButton: {
    backgroundColor: Colors.danger,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  deleteButtonText: {
    color: Colors.lightText,
    fontSize: 18,
    fontWeight: 'bold',
  },
  backButton: {
    backgroundColor: Colors.secondary,
    alignSelf: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
});

export default HistoryScreen;

