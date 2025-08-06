// Axel/screens/HomeScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, Platform } from 'react-native'; // Importar Platform
import { useFocusEffect } from '@react-navigation/native';
import Voice from 'react-native-voice'; // Solo para móvil
import * as Speech from 'expo-speech';
import { getAuth } from 'firebase/auth';
import { getTasks, updateTask } from '../services/taskService';
import CustomButton from '../components/CustomButton';
import { scheduleNotification, cancelNotification } from '../services/notificationService';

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
 * Pantalla principal de la aplicación Axel.
 * Muestra las tareas pendientes, permite añadir nuevas tareas,
 * interactuar con el asistente por voz y navegar a otras secciones.
 */
const HomeScreen = ({ navigation }) => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [speechResult, setSpeechResult] = useState('');
  const auth = getAuth();
  const userId = auth.currentUser?.uid; // Obtener el UID del usuario autenticado

  // Función para cargar las tareas desde Firestore
  const loadTasks = async () => {
    if (!userId) {
      console.log("Usuario no autenticado, no se pueden cargar tareas.");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const fetchedTasks = await getTasks(userId);
      // Filtrar tareas pendientes (no completadas)
      setTasks(fetchedTasks.filter(task => !task.completed));
    } catch (error) {
      console.error("Error al cargar las tareas:", error);
      Alert.alert("Error", "No se pudieron cargar las tareas. Inténtalo de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  // Cargar tareas cada vez que la pantalla está en foco
  useFocusEffect(
    useCallback(() => {
      loadTasks();
      return () => {
        // Limpiar cualquier estado si es necesario al salir del foco
        if (Platform.OS !== 'web' && Voice.isStarted()) {
          Voice.destroy().then(Voice.removeAllListeners);
        }
      };
    }, [userId]) // Dependencia del userId para recargar si el usuario cambia
  );

  // --- Funcionalidad de Reconocimiento de Voz (Solo para móvil) ---
  useEffect(() => {
    if (Platform.OS !== 'web') {
      Voice.onSpeechStart = onSpeechStart;
      Voice.onSpeechEnd = onSpeechEnd;
      Voice.onSpeechResults = onSpeechResults;
      Voice.onSpeechError = onSpeechError;

      return () => {
        Voice.destroy().then(Voice.removeAllListeners);
      };
    }
  }, []);

  const onSpeechStart = (e) => {
    console.log('onSpeechStart: ', e);
    setIsListening(true);
    setRecognizedText('');
    setSpeechResult('Escuchando...');
  };

  const onSpeechEnd = (e) => {
    console.log('onSpeechEnd: ', e);
    setIsListening(false);
  };

  const onSpeechResults = (e) => {
    console.log('onSpeechResults: ', e);
    if (e.value && e.value.length > 0) {
      const text = e.value[0];
      setRecognizedText(text);
      processVoiceCommand(text); // Procesar el comando de voz
    }
  };

  const onSpeechError = (e) => {
    console.log('onSpeechError: ', e);
    setIsListening(false);
    setSpeechResult('No te entendí. Por favor, intenta de nuevo.');
    Speech.speak('No te entendí. Por favor, intenta de nuevo.', { language: 'es-ES' });
  };

  const startListening = async () => {
    if (Platform.OS === 'web') {
      Alert.alert("Función no disponible", "El reconocimiento de voz por micrófono no está disponible en la versión web.");
      return;
    }
    try {
      setSpeechResult('');
      setRecognizedText('');
      await Voice.start('es-ES'); // Iniciar reconocimiento en español
    } catch (error) {
      console.error("Error al iniciar el reconocimiento de voz:", error);
      Alert.alert("Error de Voz", "No se pudo iniciar el micrófono. Asegúrate de haber concedido los permisos.");
    }
  };

  const stopListening = async () => {
    if (Platform.OS === 'web') return; // No hacer nada en web
    try {
      await Voice.stop();
    } catch (error) {
      console.error("Error al detener el reconocimiento de voz:", error);
    }
  };

  /**
   * Simula el procesamiento de un comando de voz usando IA (OpenAI/Dialogflow).
   * En una implementación real, aquí se enviaría el texto a un servicio de NLU.
   * Por ahora, se usa una lógica simple para detectar comandos de tareas.
   * @param {string} commandText - El texto reconocido por el micrófono.
   */
  const processVoiceCommand = async (commandText) => {
    setSpeechResult('Procesando tu solicitud...');
    Speech.speak('Procesando tu solicitud.', { language: 'es-ES' });

    // Lógica de simulación para interpretar comandos
    const lowerCommand = commandText.toLowerCase();

    if (lowerCommand.includes('recuérdame') || lowerCommand.includes('añadir tarea') || lowerCommand.includes('agregar tarea')) {
      // Intenta extraer la tarea y la hora (simplificado)
      const taskMatch = lowerCommand.match(/(recuérdame|añadir tarea|agregar tarea)\s+(.*?)(\s+a las\s+(\d{1,2}(:\d{2})?))?/);
      let taskDescription = 'Nueva tarea';
      let reminderTime = null;

      if (taskMatch) {
        taskDescription = taskMatch[2].replace(/a las\s+\d{1,2}(:\d{2})?/, '').trim();
        const timeString = taskMatch[4];
        if (timeString) {
          // Parsear la hora (ej. "8", "8:00", "ocho")
          let hour = parseInt(timeString.split(':')[0], 10);
          let minute = timeString.includes(':') ? parseInt(timeString.split(':')[1], 10) : 0;

          // Si el usuario dice "ocho", "nueve", etc.
          if (isNaN(hour)) {
            const numMap = { 'una': 1, 'dos': 2, 'tres': 3, 'cuatro': 4, 'cinco': 5, 'seis': 6, 'siete': 7, 'ocho': 8, 'nueve': 9, 'diez': 10, 'once': 11, 'doce': 12 };
            for (const key in numMap) {
              if (timeString.includes(key)) {
                hour = numMap[key];
                break;
              }
            }
          }
          if (!isNaN(hour)) {
            const now = new Date();
            const reminderDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0);
            // Si la hora ya pasó hoy, programar para mañana
            if (reminderDate < now) {
              reminderDate.setDate(reminderDate.getDate() + 1);
            }
            reminderTime = reminderDate;
          }
        }
      }

      const responseText = `Entendido, voy a añadir "${taskDescription}" como tarea.`;
      setSpeechResult(responseText);
      Speech.speak(responseText, { language: 'es-ES' });

      // Navegar a la pantalla de añadir tarea con los datos pre-rellenados
      navigation.navigate('AddTask', {
        initialDescription: taskDescription,
        initialReminderTime: reminderTime ? reminderTime.toISOString() : null,
      });

    } else if (lowerCommand.includes('mostrar tareas')) {
      const responseText = 'Aquí tienes tus tareas pendientes.';
      setSpeechResult(responseText);
      Speech.speak(responseText, { language: 'es-ES' });
      // No necesita navegar, ya está en la pantalla de inicio
    } else if (lowerCommand.includes('ir a historial')) {
      const responseText = 'Dirigiéndome al historial de tareas.';
      setSpeechResult(responseText);
      Speech.speak(responseText, { language: 'es-ES' });
      navigation.navigate('History');
    } else if (lowerCommand.includes('abrir perfil') || lowerCommand.includes('mi perfil')) {
      const responseText = 'Abriendo tu perfil.';
      setSpeechResult(responseText);
      Speech.speak(responseText, { language: 'es-ES' });
      navigation.navigate('Profile');
    } else {
      const responseText = 'No entendí ese comando. ¿Podrías repetirlo o intentar con "recuérdame" o "añadir tarea"?';
      setSpeechResult(responseText);
      Speech.speak(responseText, { language: 'es-ES' });
    }
  };

  /**
   * Marca una tarea como completada y la actualiza en Firestore.
   * También cancela la notificación asociada.
   * @param {object} task - La tarea a marcar como completada.
   */
  const markTaskAsCompleted = async (task) => {
    try {
      await updateTask(userId, task.id, { completed: true });
      if (Platform.OS !== 'web') { // Solo cancelar notificación en móvil
        await cancelNotification(task.notificationId);
      }
      Alert.alert("Tarea Completada", `"${task.description}" ha sido marcada como completada.`);
      loadTasks(); // Recargar la lista de tareas
      Speech.speak(`Tarea ${task.description} completada.`, { language: 'es-ES' });
    } catch (error) {
      console.error("Error al marcar tarea como completada:", error);
      Alert.alert("Error", "No se pudo marcar la tarea como completada.");
    }
  };

  /**
   * Renderiza cada elemento de la lista de tareas.
   * @param {object} item - La tarea a renderizar.
   */
  const renderTaskItem = ({ item }) => (
    <TouchableOpacity
      style={styles.taskItem}
      onPress={() => navigation.navigate('TaskDetail', { taskId: item.id })}
    >
      <View style={styles.taskContent}>
        <Text style={styles.taskDescription}>{item.description}</Text>
        {item.reminderTime && (
          <Text style={styles.taskTime}>
            Recordatorio: {new Date(item.reminderTime).toLocaleDateString('es-ES', {
              hour: '2-digit',
              minute: '2-digit',
              day: '2-digit',
              month: '2-digit',
            })}
          </Text>
        )}
      </View>
      <TouchableOpacity
        style={styles.completeButton}
        onPress={() => markTaskAsCompleted(item)}
      >
        <Text style={styles.completeButtonText}>✔️ Hecho</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Cabecera personalizada */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Axel</Text>
        <View style={styles.headerButtons}>
          <CustomButton
            title="Historial"
            onPress={() => navigation.navigate('History')}
            style={styles.smallHeaderButton}
            textStyle={styles.smallHeaderButtonText}
          />
          <CustomButton
            title="Perfil"
            onPress={() => navigation.navigate('Profile')}
            style={styles.smallHeaderButton}
            textStyle={styles.smallHeaderButtonText}
          />
        </View>
      </View>

      {/* Área de reconocimiento de voz */}
      <View style={styles.voiceArea}>
        <Text style={styles.voiceStatusText}>
          {Platform.OS === 'web'
            ? 'El reconocimiento de voz no está disponible en la versión web. Usa el botón "Añadir Tarea Manualmente".'
            : (speechResult || 'Presiona el micrófono para hablar con Axel')
          }
        </Text>
        {isListening && Platform.OS !== 'web' && <ActivityIndicator size="small" color={Colors.primary} />}
        {recognizedText && Platform.OS !== 'web' ? <Text style={styles.recognizedText}>Tú dijiste: "{recognizedText}"</Text> : null}
      </View>

      {/* Botón de micrófono grande (solo visible y funcional en móvil) */}
      {Platform.OS !== 'web' && (
        <TouchableOpacity
          style={styles.microphoneButton}
          onPress={isListening ? stopListening : startListening}
        >
          <Text style={styles.microphoneButtonText}>
            {isListening ? '🔴 Detener' : '🎤 Hablar con Axel'}
          </Text>
        </TouchableOpacity>
      )}


      {/* Lista de tareas pendientes */}
      <Text style={styles.sectionTitle}>Tareas Pendientes</Text>
      {loading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={styles.loadingList} />
      ) : tasks.length === 0 ? (
        <Text style={styles.emptyListText}>No tienes tareas pendientes. ¡Bien hecho!</Text>
      ) : (
        <FlatList
          data={tasks}
          renderItem={renderTaskItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.taskList}
        />
      )}

      {/* Botón para añadir tarea manualmente */}
      <CustomButton
        title="➕ Añadir Tarea Manualmente"
        onPress={() => navigation.navigate('AddTask')}
        style={styles.addTaskButton}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: 0, // No padding top para la cabecera personalizada
  },
  header: {
    backgroundColor: Colors.primary,
    paddingTop: 50, // Espacio para la barra de estado
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 5,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.lightText,
  },
  headerButtons: {
    flexDirection: 'row',
  },
  smallHeaderButton: {
    backgroundColor: Colors.secondary,
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginLeft: 10,
    minWidth: 80,
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 3,
  },
  smallHeaderButtonText: {
    fontSize: 16,
    color: Colors.lightText,
    fontWeight: '600',
  },
  voiceArea: {
    backgroundColor: Colors.lightText,
    margin: 20,
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  voiceStatusText: {
    fontSize: 18,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  recognizedText: {
    fontSize: 16,
    fontStyle: 'italic',
    color: Colors.text,
    marginTop: 10,
  },
  microphoneButton: {
    backgroundColor: Colors.primary,
    width: 180,
    height: 180,
    borderRadius: 90,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginVertical: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  microphoneButtonText: {
    color: Colors.lightText,
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text,
    marginLeft: 20,
    marginTop: 10,
    marginBottom: 10,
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
    paddingHorizontal: 15,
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
  completeButton: {
    backgroundColor: Colors.success,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  completeButtonText: {
    color: Colors.lightText,
    fontSize: 16,
    fontWeight: 'bold',
  },
  addTaskButton: {
    alignSelf: 'center',
    marginTop: 20,
    marginBottom: 30,
    backgroundColor: Colors.secondary, // Un azul diferente para destacar
  },
});

export default HomeScreen;

