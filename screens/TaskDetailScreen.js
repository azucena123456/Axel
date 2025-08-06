// Axel/screens/TaskDetailScreen.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const TaskDetailScreen = ({ route }) => {
  // Aquí se extrae la tarea de los parámetros de la ruta
  const { task } = route.params;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Detalle de la Tarea</Text>
      <Text style={styles.taskText}>Descripción: {task.description}</Text>
      <Text style={styles.taskText}>Recordatorio: {task.reminder}</Text>
      {/* Puedes mostrar más detalles de la tarea aquí */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  taskText: {
    fontSize: 18,
    marginBottom: 10,
  },
});

// ¡ESTA LÍNEA ES CRUCIAL!
// Asegúrate de que tu componente se exporte como 'default'
export default TaskDetailScreen;
