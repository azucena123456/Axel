// Axel/screens/WelcomeScreen.js
import React from 'react';
import { View, Text, StyleSheet, Image, Dimensions } from 'react-native';
import CustomButton from '../components/CustomButton';

// Colores para la interfaz
const Colors = {
  primary: '#4A90E2', // Azul fuerte
  secondary: '#87CEEB', // Azul cielo
  background: '#E0F2F7', // Azul muy claro
  text: '#333333',
  lightText: '#FFFFFF',
};

const { width, height } = Dimensions.get('window');

/**
 * Pantalla de bienvenida de la aplicación Axel.
 * Ofrece opciones para iniciar sesión o registrarse.
 */
const WelcomeScreen = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Image
          source={require('../assets/icon.png')} // Asegúrate de tener un icono en assets/icon.png
          style={styles.logo}
        />
        <Text style={styles.appName}>Axel</Text>
        <Text style={styles.tagline}>Tu asistente personal para el día a día</Text>
      </View>

      <View style={styles.buttonContainer}>
        <CustomButton
          title="Iniciar Sesión"
          onPress={() => navigation.navigate('Login')}
          style={styles.button}
          textStyle={styles.buttonText}
        />
        <CustomButton
          title="Registrarse"
          onPress={() => navigation.navigate('Register')}
          style={[styles.button, styles.registerButton]}
          textStyle={styles.buttonText}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'space-around', // Distribuye el contenido verticalmente
    alignItems: 'center',
    padding: 20,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: height * 0.1, // Margen superior relativo a la altura de la pantalla
  },
  logo: {
    width: width * 0.4, // Tamaño del logo relativo al ancho de la pantalla
    height: width * 0.4,
    resizeMode: 'contain',
    marginBottom: 20,
  },
  appName: {
    fontSize: 48,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 10,
  },
  tagline: {
    fontSize: 20,
    color: Colors.text,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  buttonContainer: {
    width: '80%', // Ancho de los botones
    marginBottom: height * 0.05, // Margen inferior relativo a la altura
  },
  button: {
    width: '100%', // El botón personalizado ya tiene un minWidth, pero aquí aseguramos el 100% del contenedor
    backgroundColor: Colors.primary,
  },
  buttonText: {
    fontSize: 24, // Texto más grande para los botones principales
  },
  registerButton: {
    backgroundColor: Colors.secondary, // Un azul más suave para el botón de registro
  },
});

export default WelcomeScreen;

