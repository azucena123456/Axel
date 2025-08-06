// Axel/services/authService.js
import { auth } from '../config/firebaseConfig';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, signInAnonymously } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native'; // Importar Platform

const BIOMETRICS_KEY = 'biometrics_enabled_for_user_';

/**
 * Servicio para gestionar la autenticación de usuarios y la biometría.
 */

/**
 * Registra un nuevo usuario con correo electrónico y contraseña.
 * @param {string} email - Correo electrónico del usuario.
 * @param {string} password - Contraseña del usuario.
 * @returns {Promise<UserCredential>} Objeto de credenciales del usuario.
 */
export const registerUser = async (email, password) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    console.log("Usuario registrado:", userCredential.user.uid);
    // Al registrar, por defecto, la biometría no está habilitada
    if (Platform.OS !== 'web') { // Solo guardar en AsyncStorage en plataformas nativas
      await AsyncStorage.setItem(BIOMETRICS_KEY + userCredential.user.uid, 'false');
    }
    return userCredential;
  } catch (error) {
    console.error("Error al registrar usuario:", error);
    throw error;
  }
};

/**
 * Inicia sesión de un usuario con correo electrónico y contraseña.
 * @param {string} email - Correo electrónico del usuario.
 * @param {string} password - Contraseña del usuario.
 * @returns {Promise<UserCredential>} Objeto de credenciales del usuario.
 */
export const signInUser = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    console.log("Usuario inició sesión:", userCredential.user.uid);
    return userCredential;
  } catch (error) {
    console.error("Error al iniciar sesión:", error);
    throw error;
  }
};

/**
 * Cierra la sesión del usuario actual.
 * @returns {Promise<void>}
 */
export const signOutUser = async () => {
  try {
    await signOut(auth);
    console.log("Sesión cerrada.");
  } catch (error) {
    console.error("Error al cerrar sesión:", error);
    throw error;
  }
};

/**
 * Habilita la autenticación biométrica para un usuario específico.
 * Guarda el estado en AsyncStorage. Solo para plataformas nativas.
 * @param {string} userId - ID del usuario para el que se habilita la biometría.
 * @returns {Promise<boolean>} True si se habilitó con éxito, false en caso contrario.
 */
export const enableBiometricsForUser = async (userId) => {
  if (Platform.OS === 'web') {
    console.warn("La biometría no está disponible en la web.");
    return false;
  }
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Autentícate para habilitar la biometría',
      cancelLabel: 'Cancelar',
      disableDeviceFallback: true, // Solo biometría, no PIN/patrón
    });

    if (result.success) {
      await AsyncStorage.setItem(BIOMETRICS_KEY + userId, 'true');
      console.log("Biometría habilitada para el usuario:", userId);
      return true;
    } else {
      console.log("Autenticación biométrica fallida o cancelada:", result.error);
      return false;
    }
  } catch (error) {
    console.error("Error al intentar habilitar biometría:", error);
    return false;
  }
};

/**
 * Verifica si la autenticación biométrica está habilitada para el usuario actual.
 * Solo para plataformas nativas.
 * @returns {Promise<boolean>} True si está habilitada, false en caso contrario.
 */
export const checkBiometricsEnabled = async () => {
  if (Platform.OS === 'web') {
    return false;
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    return false; // No hay usuario autenticado
  }
  try {
    const enabled = await AsyncStorage.getItem(BIOMETRICS_KEY + currentUser.uid);
    return enabled === 'true';
  } catch (error) {
    console.error("Error al verificar si la biometría está habilitada:", error);
    return false;
  }
};

/**
 * Autentica al usuario usando biometría.
 * Si tiene éxito, inicia sesión anónimamente en Firebase para mantener el estado.
 * NOTA: Esta es una simplificación. En una app real, la biometría se usaría
 * para desbloquear credenciales almacenadas de forma segura y luego iniciar sesión
 * con esas credenciales (ej. con `signInWithCredential` si usas Firebase Auth con proveedores).
 * Para este caso, simulamos el inicio de sesión anónimo para mantener la sesión activa.
 * Solo para plataformas nativas.
 * @returns {Promise<boolean>} True si la autenticación biométrica fue exitosa.
 */
export const authenticateWithBiometrics = async () => {
  if (Platform.OS === 'web') {
    console.warn("La biometría no está disponible en la web.");
    return false;
  }
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();

    if (!hasHardware || !isEnrolled) {
      Alert.alert("Error", "Tu dispositivo no soporta autenticación biométrica o no tienes ninguna configurada.");
      return false;
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Autentícate con tu huella digital o Face ID',
      cancelLabel: 'Cancelar',
      disableDeviceFallback: true, // Solo biometría, no PIN/patrón
    });

    if (result.success) {
      console.log("Autenticación biométrica exitosa.");
      // Si la biometría es exitosa, aseguramos que el usuario esté autenticado en Firebase
      // Esto es una simplificación; en un flujo real, podrías usar una credencial de Firebase
      // previamente almacenada y segura para iniciar sesión.
      if (!auth.currentUser) {
        await signInAnonymously(auth); // Iniciar sesión anónima si no hay sesión activa
        console.log("Usuario anónimo iniciado después de biometría exitosa.");
      }
      return true;
    } else {
      console.log("Autenticación biométrica fallida o cancelada:", result.error);
      return false;
    }
  } catch (error) {
    console.error("Error durante la autenticación biométrica:", error);
    return false;
  }
};

