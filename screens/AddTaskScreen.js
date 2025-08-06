// Axel/screens/AddTaskScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert, Image, ActivityIndicator, Platform } from 'react-native'; // Importar Platform
import DateTimePicker from '@react-native-community/datetimepicker';
import CustomButton from '../components/CustomButton';
import { addTask } from '../services/taskService';
import { getAuth } from 'firebase/auth';
import * as ImagePicker from 'expo-image-picker';
// FileSystem no es estrictamente necesario para la funcionalidad principal de ImagePicker y Blob
import { uploadImage } from '../services/taskService'; // Usamos la misma función de servicio
import { scheduleNotification } from '../services/notificationService';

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
 * Pantalla para añadir una nueva tarea.
 * Permite al usuario introducir una descripción, seleccionar una fecha/hora
 * para el recordatorio y adjuntar una imagen.
 */
const AddTaskScreen = ({ navigation, route }) => {
  const [description, setDescription] = useState('');
  const [reminderTime, setReminderTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [imageUri, setImageUri] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingTask, setSavingTask] = useState(false);

  const auth = getAuth();
  const userId = auth.currentUser?.uid;

  // Rellenar campos si vienen de un comando de voz
  useEffect(() => {
    if (route.params?.initialDescription) {
      setDescription(route.params.initialDescription);
    }
    if (route.params?.initialReminderTime) {
      setReminderTime(new Date(route.params.initialReminderTime));
    }
  }, [route.params]);

  const onChangeDate = (event, selectedDate) => {
    const currentDate = selectedDate || reminderTime;
    setShowDatePicker(false);
    setReminderTime(currentDate);
    // En web, DateTimePicker puede mostrar ambos al mismo tiempo o no tener un flujo tan secuencial
    if (Platform.OS !== 'web') {
      setShowTimePicker(true); // Mostrar el selector de hora después de la fecha en móvil
    }
  };

  const onChangeTime = (event, selectedTime) => {
    const currentTime = selectedTime || reminderTime;
    setShowTimePicker(false);
    setReminderTime(currentTime);
  };

  /**
   * Maneja la selección de imagen desde la galería o la cámara.
   * @param {boolean} useCamera - Si es true, usa la cámara; de lo contrario, la galería.
   */
  const pickImage = async (useCamera) => {
    let result;
    if (useCamera) {
      // Pedir permiso de cámara solo en plataformas nativas
      if (Platform.OS !== 'web') {
        await ImagePicker.requestCameraPermissionsAsync();
      }
      result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.5,
      });
    } else {
      // Pedir permiso de galería solo en plataformas nativas
      if (Platform.OS !== 'web') {
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      }
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.5,
      });
    }

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  /**
   * Guarda la tarea en Firebase Firestore y programa la notificación.
   */
  const handleAddTask = async () => {
    if (!description.trim()) {
      Alert.alert("Error", "Por favor, introduce una descripción para la tarea.");
      return;
    }
    if (!userId) {
      Alert.alert("Error", "Usuario no autenticado. Por favor, reinicia la aplicación.");
      return;
    }

    setSavingTask(true);
    let imageUrl = null;

    try {
      // 1. Subir la imagen si existe
      if (imageUri) {
        setUploadingImage(true);
        imageUrl = await uploadImage(imageUri, userId);
        setUploadingImage(false);
      }

      // 2. Crear el objeto de la tarea
      const newTask = {
        description: description.trim(),
        reminderTime: reminderTime.toISOString(), // Guardar como ISO string
        completed: false,
        createdAt: new Date().toISOString(),
        imageUrl: imageUrl, // URL de la imagen en Storage
        notificationId: null, // Se llenará después de programar la notificación
      };

      // 3. Guardar la tarea en Firestore para obtener su ID
      const taskId = await addTask(userId, newTask);

      // 4. Programar la notificación y actualizar la tarea con el ID de la notificación
      // Solo programar notificaciones si no es web
      let notificationId = null;
      if (Platform.OS !== 'web') {
        notificationId = await scheduleNotification(
          `Hola, recuerda: ${description.trim()}`,
          'Es hora de tu recordatorio.',
          reminderTime
        );
        if (notificationId) {
          await addTask(userId, { notificationId: notificationId }, taskId); // Actualiza la tarea con el ID de la notificación
        }
      }


      Alert.alert("Éxito", "Tarea añadida y recordatorio programado.");
      setDescription('');
      setReminderTime(new Date());
      setImageUri(null);
      navigation.goBack(); // Volver a la pantalla anterior (Home)

    } catch (error) {
      console.error("Error al añadir tarea:", error);
      Alert.alert("Error", "No se pudo añadir la tarea. Inténtalo de nuevo.");
    } finally {
      setSavingTask(false);
      setUploadingImage(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.label}>Descripción de la Tarea:</Text>
        <TextInput
          style={styles.input}
          placeholder="Ej: Tomar mi medicina"
          placeholderTextColor="#999"
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <Text style={styles.label}>Recordatorio:</Text>
        <CustomButton
          title={`Fecha: ${reminderTime.toLocaleDateString('es-ES')}`}
          onPress={() => setShowDatePicker(true)}
          style={styles.dateButton}
          textStyle={styles.dateButtonText}
        />
        {showDatePicker && (
          <DateTimePicker
            value={reminderTime}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'} // 'spinner' para iOS, 'default' para Android/Web
            onChange={onChangeDate}
            minimumDate={new Date()}
          />
        )}
        <CustomButton
          title={`Hora: ${reminderTime.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`}
          onPress={() => setShowTimePicker(true)}
          style={styles.dateButton}
          textStyle={styles.dateButtonText}
        />
        {showTimePicker && (
          <DateTimePicker
            value={reminderTime}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'} // 'spinner' para iOS, 'default' para Android/Web
            onChange={onChangeTime}
          />
        )}

        <Text style={styles.label}>Adjuntar Imagen (Opcional):</Text>
        {imageUri && (
          <Image source={{ uri: imageUri }} style={styles.imagePreview} />
        )}
        <View style={styles.imageButtonsContainer}>
          <CustomButton
            title="📸 Tomar Foto"
            onPress={() => pickImage(true)}
            style={styles.imageButton}
            textStyle={styles.imageButtonText}
          />
          <CustomButton
            title="🖼️ Elegir de Galería"
            onPress={() => pickImage(false)}
            style={styles.imageButton}
            textStyle={styles.imageButtonText}
          />
        </View>
        {uploadingImage && <ActivityIndicator size="small" color={Colors.primary} style={styles.activityIndicator} />}


        <CustomButton
          title={savingTask ? "Guardando..." : "Guardar Tarea"}
          onPress={handleAddTask}
          style={styles.saveButton}
          textStyle={styles.saveButtonText}
          disabled={savingTask}
        />
        {savingTask && <ActivityIndicator size="large" color={Colors.primary} style={styles.activityIndicator} />}

      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 20,
  },
  card: {
    backgroundColor: Colors.lightText,
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
    marginBottom: 30,
  },
  label: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 10,
    marginTop: 15,
  },
  input: {
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    padding: 15,
    fontSize: 18,
    color: Colors.text,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ddd',
    minHeight: 80, // Para descripciones más largas
    textAlignVertical: 'top',
  },
  dateButton: {
    backgroundColor: Colors.secondary,
    paddingVertical: 12,
    marginBottom: 10,
  },
  dateButtonText: {
    fontSize: 18,
  },
  imageButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
    marginBottom: 15,
  },
  imageButton: {
    backgroundColor: '#6CB4EE', // Un azul más claro para los botones de imagen
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    minWidth: '45%',
  },
  imageButtonText: {
    fontSize: 16,
    color: Colors.lightText,
  },
  imagePreview: {
    width: '100%',
    height: 200,
    borderRadius: 10,
    marginTop: 10,
    marginBottom: 15,
    resizeMode: 'cover',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  saveButton: {
    backgroundColor: Colors.primary,
    marginTop: 20,
  },
  saveButtonText: {
    fontSize: 20,
  },
  activityIndicator: {
    marginTop: 10,
  }
});

export default AddTaskScreen;

