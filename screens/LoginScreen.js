// Axel/screens/LoginScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert, ActivityIndicator, Platform } from 'react-native'; // Importar Platform
import CustomButton from '../components/CustomButton';
import { signInUser, checkBiometricsEnabled, authenticateWithBiometrics } from '../services/authService';
import * as LocalAuthentication from 'expo-local-authentication';

// Colores para la interfaz
const Colors = {
  primary: '#4A90E2', // Azul fuerte
  secondary: '#87CEEB', // Azul cielo
  background: '#E0F2F7', // Azul muy claro
  text: '#333333',
  lightText: '#FFFFFF',
};

/**
 * Pantalla de inicio de sesión.
 * Permite al usuario iniciar sesión con correo electrónico y contraseña,
 * o usar autenticación biométrica si está habilitada (solo móvil).
 */
const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [biometricsEnabled, setBiometricsEnabled] = useState(false);

  useEffect(() => {
    // Verificar disponibilidad de biometría al cargar la pantalla, solo en plataformas nativas
    const checkBiometrics = async () => {
      if (Platform.OS !== 'web') {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        setBiometricsAvailable(hasHardware && isEnrolled);

        // Solo verificar si la biometría está habilitada para el usuario si hay hardware
        if (hasHardware && isEnrolled) {
          const enabled = await checkBiometricsEnabled();
          setBiometricsEnabled(enabled);
        }
      }
    };
    checkBiometrics();
  }, []);

  /**
   * Maneja el inicio de sesión con correo electrónico y contraseña.
   */
  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Por favor, ingresa tu correo y contraseña.");
      return;
    }

    setLoading(true);
    try {
      await signInUser(email, password);
      // La navegación a 'Home' se maneja automáticamente en App.js
    } catch (error) {
      console.error("Error al iniciar sesión:", error);
      let errorMessage = "Credenciales inválidas. Inténtalo de nuevo.";
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
        errorMessage = "Correo o contraseña incorrectos.";
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = "El formato del correo electrónico es inválido.";
      }
      Alert.alert("Error de Inicio de Sesión", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Maneja el inicio de sesión con autenticación biométrica.
   * Solo disponible en plataformas nativas.
   */
  const handleBiometricLogin = async () => {
    if (Platform.OS === 'web') {
      Alert.alert("Función no disponible", "La autenticación biométrica solo está disponible en dispositivos móviles.");
      return;
    }
    setLoading(true);
    try {
      const success = await authenticateWithBiometrics();
      if (success) {
        // La navegación a 'Home' se maneja automáticamente en App.js
      } else {
        Alert.alert("Autenticación Fallida", "No se pudo verificar tu identidad con biometría.");
      }
    } catch (error) {
      console.error("Error en autenticación biométrica:", error);
      Alert.alert("Error", "Ocurrió un problema con la autenticación biométrica.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Bienvenido de Nuevo</Text>

        <Text style={styles.label}>Correo Electrónico:</Text>
        <TextInput
          style={styles.input}
          placeholder="ejemplo@correo.com"
          placeholderTextColor="#999"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>Contraseña:</Text>
        <TextInput
          style={styles.input}
          placeholder="Tu contraseña"
          placeholderTextColor="#999"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <CustomButton
          title={loading ? "Iniciando Sesión..." : "Iniciar Sesión"}
          onPress={handleLogin}
          style={styles.loginButton}
          textStyle={styles.buttonText}
          disabled={loading}
        />
        {loading && <ActivityIndicator size="large" color={Colors.primary} style={styles.activityIndicator} />}

        {biometricsAvailable && biometricsEnabled && Platform.OS !== 'web' && ( // Mostrar solo si es móvil y biometría está disponible/habilitada
          <CustomButton
            title="👆 Iniciar Sesión con Huella/Face ID"
            onPress={handleBiometricLogin}
            style={styles.biometricButton}
            textStyle={styles.buttonText}
            disabled={loading}
          />
        )}

        <CustomButton
          title="¿No tienes cuenta? Regístrate"
          onPress={() => navigation.navigate('Register')}
          style={styles.registerLinkButton}
          textStyle={styles.registerLinkText}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: Colors.lightText,
    borderRadius: 15,
    padding: 25,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 25,
    textAlign: 'center',
  },
  label: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 8,
    marginTop: 10,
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
  },
  loginButton: {
    backgroundColor: Colors.primary,
    marginTop: 20,
  },
  buttonText: {
    fontSize: 20,
  },
  biometricButton: {
    backgroundColor: Colors.secondary,
    marginTop: 15,
  },
  registerLinkButton: {
    backgroundColor: 'transparent',
    marginTop: 15,
    borderWidth: 0,
    shadowOpacity: 0,
    elevation: 0,
  },
  registerLinkText: {
    color: Colors.primary,
    fontSize: 18,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  activityIndicator: {
    marginTop: 10,
  }
});

export default LoginScreen;

