// Axel/screens/ProfileScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Alert, Slider, Platform } from 'react-native';
import CustomButton from '../components/CustomButton';
import * as Speech from 'expo-speech';
import { getAuth } from 'firebase/auth';
import { signOutUser, checkBiometricsEnabled } from '../services/authService';
import * as LocalAuthentication from 'expo-local-authentication';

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
 * Pantalla de perfil de usuario.
 * Permite configurar opciones de accesibilidad y personalización de voz.
 */
const ProfileScreen = ({ navigation }) => {
  const [isLargeFont, setIsLargeFont] = useState(false);
  const [voiceRate, setVoiceRate] = useState(1.0); // 0.5 a 2.0
  const [selectedVoice, setSelectedVoice] = useState(null); // Para futuras implementaciones de selección de voz
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [biometricsEnabledForUser, setBiometricsEnabledForUser] = useState(false); // Estado para si el usuario ha habilitado la biometría

  const auth = getAuth();
  const userId = auth.currentUser?.uid;

  useEffect(() => {
    // Verificar disponibilidad y estado de biometría al cargar el perfil
    const checkBiometricsStatus = async () => {
      if (Platform.OS !== 'web') {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        setBiometricsAvailable(hasHardware && isEnrolled);

        if (hasHardware && isEnrolled) {
          const enabled = await checkBiometricsEnabled();
          setBiometricsEnabledForUser(enabled);
        }
      }
    };
    checkBiometricsStatus();
  }, [userId]); // Dependencia del userId para recargar si el usuario cambia

  /**
   * Cambia el tamaño de la fuente en la aplicación (simulado).
   * En una app real, esto podría usar un Context API para aplicar el cambio globalmente.
   */
  const toggleLargeFont = () => {
    setIsLargeFont(previousState => !previousState);
    Alert.alert("Ajuste de Fuente", `El tamaño de la fuente ha sido ${isLargeFont ? 'normalizado' : 'ampliado'}.`);
  };

  /**
   * Prueba la configuración de voz actual.
   */
  const testVoiceSettings = () => {
    const textToSpeak = "Hola, esta es una prueba de voz de Axel.";
    Speech.speak(textToSpeak, {
      language: 'es-ES',
      rate: voiceRate,
      // voice: selectedVoice // Descomentar cuando se implemente la selección de voz
    });
  };

  /**
   * Cierra la sesión del usuario.
   */
  const handleLogout = async () => {
    Alert.alert(
      "Cerrar Sesión",
      "¿Estás seguro de que quieres cerrar tu sesión?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí",
          onPress: async () => {
            try {
              await signOutUser(); // Llama a la función de cerrar sesión del servicio
              Alert.alert("Sesión Cerrada", "Has cerrado tu sesión con éxito.");
              // La navegación se maneja automáticamente en App.js al cambiar el estado de autenticación
            } catch (error) {
              console.error("Error al cerrar sesión:", error);
              Alert.alert("Error", "No se pudo cerrar la sesión.");
            }
          },
          style: "destructive",
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Configuración de Accesibilidad</Text>

        <View style={styles.settingItem}>
          <Text style={[styles.settingLabel, isLargeFont && styles.largeFontText]}>
            Tamaño de Fuente Grande
          </Text>
          <Switch
            onValueChange={toggleLargeFont}
            value={isLargeFont}
            trackColor={{ false: "#767577", true: Colors.primary }}
            thumbColor={isLargeFont ? Colors.lightText : "#f4f3f4"}
          />
        </View>

        {/* Mostrar opción de biometría solo en móvil si está disponible */}
        {Platform.OS !== 'web' && biometricsAvailable && (
          <View style={styles.settingItem}>
            <Text style={[styles.settingLabel, isLargeFont && styles.largeFontText]}>
              Autenticación Biométrica
            </Text>
            <Switch
              // Aquí podrías añadir una función para habilitar/deshabilitar la biometría desde el perfil
              // Por ahora, solo muestra el estado si ya está habilitada
              value={biometricsEnabledForUser}
              onValueChange={(newValue) => {
                Alert.alert(
                  "Ajuste de Biometría",
                  newValue
                    ? "Para deshabilitar la biometría, puedes hacerlo desde la configuración de seguridad de tu dispositivo."
                    : "Para habilitar la biometría, puedes hacerlo al iniciar sesión o desde la configuración de seguridad de tu dispositivo."
                );
                // No se cambia el estado directamente aquí, ya que depende de la configuración del sistema
              }}
              trackColor={{ false: "#767577", true: Colors.primary }}
              thumbColor={biometricsEnabledForUser ? Colors.lightText : "#f4f3f4"}
              disabled={true} // Deshabilitado para que el usuario no lo cambie directamente aquí, sino desde el SO o el flujo de login
            />
          </View>
        )}

        <Text style={[styles.settingLabel, isLargeFont && styles.largeFontText]}>
          ID de Usuario:
        </Text>
        <Text style={[styles.userIdText, isLargeFont && styles.largeFontText]}>
          {userId || 'No disponible'}
        </Text>
        <Text style={styles.userIdHint}>
          Comparte este ID con tus familiares para que puedan añadir tareas remotamente.
        </Text>

      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Personalización de Voz de Axel</Text>

        <View style={styles.settingItem}>
          <Text style={[styles.settingLabel, isLargeFont && styles.largeFontText]}>
            Velocidad de Habla ({voiceRate.toFixed(1)})
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={0.5}
            maximumValue={2.0}
            step={0.1}
            value={voiceRate}
            onValueChange={setVoiceRate}
            minimumTrackTintColor={Colors.primary}
            maximumTrackTintColor="#d3d3d3"
            thumbTintColor={Colors.primary}
          />
        </View>

        <CustomButton
          title="🔊 Probar Voz"
          onPress={testVoiceSettings}
          style={styles.testVoiceButton}
          textStyle={styles.testVoiceButtonText}
        />

        {/* Futura implementación: selección de tipo de voz (ej. voz masculina/femenina) */}
        {/* <Text style={[styles.settingLabel, isLargeFont && styles.largeFontText]}>Tipo de Voz:</Text>
        <Picker
          selectedValue={selectedVoice}
          onValueChange={(itemValue, itemIndex) => setSelectedVoice(itemValue)}
          style={styles.picker}
        >
          <Picker.Item label="Voz Predeterminada" value={null} />
          <Picker.Item label="Voz 1 (Femenina)" value="es-ES-Wavenet-A" />
          <Picker.Item label="Voz 2 (Masculina)" value="es-ES-Wavenet-B" />
        </Picker> */}
      </View>

      <CustomButton
        title="Volver a Inicio"
        onPress={() => navigation.goBack()}
        style={styles.backButton}
      />
      <CustomButton
        title="Cerrar Sesión"
        onPress={handleLogout}
        style={styles.logoutButton}
        textStyle={styles.logoutButtonText}
      />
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
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 15,
    textAlign: 'center',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  settingLabel: {
    fontSize: 18,
    color: Colors.text,
    flex: 1,
  },
  largeFontText: {
    fontSize: 22, // Aumenta el tamaño de la fuente
  },
  userIdText: {
    fontSize: 16,
    color: Colors.text,
    marginTop: 5,
    marginBottom: 5,
    fontWeight: 'bold',
  },
  userIdHint: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    marginBottom: 10,
  },
  slider: {
    width: '60%',
    height: 40,
  },
  testVoiceButton: {
    backgroundColor: Colors.secondary,
    marginTop: 20,
  },
  testVoiceButtonText: {
    fontSize: 18,
  },
  backButton: {
    backgroundColor: Colors.secondary,
    alignSelf: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  logoutButton: {
    backgroundColor: Colors.danger,
    alignSelf: 'center',
    marginBottom: 30,
  },
  logoutButtonText: {
    fontSize: 18,
  },
  picker: {
    height: 50,
    width: '100%',
    color: Colors.text,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 15,
  }
});

export default ProfileScreen;
