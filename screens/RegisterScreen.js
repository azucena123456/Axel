// Axel/screens/RegisterScreen.js
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert, ActivityIndicator, Platform } from 'react-native'; // Importar Platform
import CustomButton from '../components/CustomButton';
import { registerUser, enableBiometricsForUser } from '../services/authService';
// AsyncStorage se importa en authService, no directamente aquí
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
 * Pantalla de registro de usuario.
 * Permite al usuario crear una cuenta con correo electrónico y contraseña.
 * Ofrece la opción de configurar la autenticación biométrica después del registro exitoso (solo móvil).
 */
const RegisterScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  /**
   * Maneja el proceso de registro de usuario.
   */
  const handleRegister = async () => {
    if (!email || !password || !confirmPassword) {
      Alert.alert("Error", "Por favor, completa todos los campos.");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Error", "Las contraseñas no coinciden.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Error", "La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setLoading(true);
    try {
      const userCredential = await registerUser(email, password);
      const user = userCredential.user;
      Alert.alert("Registro Exitoso", "¡Tu cuenta ha sido creada!");

      // Preguntar al usuario si desea habilitar la biometría, solo en plataformas nativas
      if (Platform.OS !== 'web') {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();

        if (hasHardware && isEnrolled) {
          Alert.alert(
            "Autenticación Biométrica",
            "¿Deseas habilitar la autenticación con huella digital/Face ID para iniciar sesión más rápido?",
            [
              { text: "Ahora no", style: "cancel" },
              {
                text: "Sí, habilitar",
                onPress: async () => {
                  const success = await enableBiometricsForUser(user.uid);
                  if (success) {
                    Alert.alert("Biometría Habilitada", "Puedes usar tu huella digital/Face ID para iniciar sesión.");
                  } else {
                    Alert.alert("Error", "No se pudo habilitar la biometría. Inténtalo más tarde.");
                  }
                  navigation.replace('Home'); // Navegar a Home después de la opción de biometría
                }
              },
            ]
          );
        } else {
          navigation.replace('Home'); // Navegar directamente a Home si no hay biometría disponible
        }
      } else {
        // En web, simplemente navegar a Home
        navigation.replace('Home');
      }

    } catch (error) {
      console.error("Error al registrar:", error);
      let errorMessage = "Ocurrió un error al registrar. Inténtalo de nuevo.";
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = "Este correo electrónico ya está en uso.";
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = "El formato del correo electrónico es inválido.";
      }
      Alert.alert("Error de Registro", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Crea tu Cuenta</Text>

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
          placeholder="Mínimo 6 caracteres"
          placeholderTextColor="#999"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Text style={styles.label}>Confirmar Contraseña:</Text>
        <TextInput
          style={styles.input}
          placeholder="Repite tu contraseña"
          placeholderTextColor="#999"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        <CustomButton
          title={loading ? "Registrando..." : "Registrarse"}
          onPress={handleRegister}
          style={styles.registerButton}
          textStyle={styles.buttonText}
          disabled={loading}
        />
        {loading && <ActivityIndicator size="large" color={Colors.primary} style={styles.activityIndicator} />}

        <CustomButton
          title="¿Ya tienes cuenta? Inicia Sesión"
          onPress={() => navigation.navigate('Login')}
          style={styles.loginLinkButton}
          textStyle={styles.loginLinkText}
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
  registerButton: {
    backgroundColor: Colors.primary,
    marginTop: 20,
  },
  buttonText: {
    fontSize: 20,
  },
  loginLinkButton: {
    backgroundColor: 'transparent',
    marginTop: 15,
    borderWidth: 0,
    shadowOpacity: 0,
    elevation: 0,
  },
  loginLinkText: {
    color: Colors.primary,
    fontSize: 18,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  activityIndicator: {
    marginTop: 10,
  }
});

export default RegisterScreen;

