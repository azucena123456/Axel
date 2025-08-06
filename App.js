// Axel/App.js
import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, View, StyleSheet, Text, Platform } from 'react-native'; // Importar Platform
import { initializeFirebase, auth } from './config/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import * as Notifications from 'expo-notifications';

// Importar pantallas
import WelcomeScreen from './screens/WelcomeScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import HomeScreen from './screens/HomeScreen';
import AddTaskScreen from './screens/AddTaskScreen';
import TaskDetailScreen from './screens/TaskDetailScreen';
import HistoryScreen from './screens/HistoryScreen';
import ProfileScreen from './screens/ProfileScreen';

// Configuración de notificaciones (para que se muestren cuando la app está en primer plano)
// Esto es principalmente relevante para plataformas nativas.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

const Stack = createNativeStackNavigator();

export default function App() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null); // Estado para el usuario autenticado

  useEffect(() => {
    // Inicializar Firebase
    const initApp = async () => {
      try {
        await initializeFirebase();
        // Solicitar permisos de notificación al inicio de la app, solo en plataformas nativas
        if (Platform.OS !== 'web') {
          const { status } = await Notifications.requestPermissionsAsync();
          if (status !== 'granted') {
            console.warn('Permiso de notificaciones no concedido!');
          }
        }
      } catch (error) {
        console.error("Error al inicializar la app:", error);
      }
    };

    initApp();

    // Listener para el estado de autenticación de Firebase
    // Esto se ejecutará cada vez que el estado de autenticación cambie (login, logout)
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false); // Una vez que sabemos si hay un usuario o no, la carga inicial termina
    });

    return unsubscribe; // Limpiar el listener al desmontar el componente
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={styles.loadingText}>Cargando Axel...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#4A90E2', // Azul primario para la cabecera
          },
          headerTintColor: '#fff', // Color del texto de la cabecera
          headerTitleStyle: {
            fontWeight: 'bold',
            fontSize: 22,
          },
          headerShadowVisible: false, // Quita la sombra del header
        }}
      >
        {user ? (
          // Si el usuario está autenticado, muestra las pantallas principales
          <>
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{ title: 'Axel - Tu Asistente', headerShown: false }} // Oculta el header para usar uno personalizado en HomeScreen
            />
            <Stack.Screen
              name="AddTask"
              component={AddTaskScreen}
              options={{ title: 'Añadir Tarea' }}
            />
            <Stack.Screen
              name="TaskDetail"
              component={TaskDetailScreen}
              options={{ title: 'Detalle de Tarea' }}
            />
            <Stack.Screen
              name="History"
              component={HistoryScreen}
              options={{ title: 'Historial de Tareas' }}
            />
            <Stack.Screen
              name="Profile"
              component={ProfileScreen}
              options={{ title: 'Mi Perfil' }}
            />
          </>
        ) : (
          // Si no hay usuario autenticado, muestra las pantallas de autenticación
          <>
            <Stack.Screen
              name="Welcome"
              component={WelcomeScreen}
              options={{ headerShown: false }} // Oculta el header
            />
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ title: 'Iniciar Sesión' }}
            />
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{ title: 'Registrarse' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E0F2F7', // Fondo azul claro
  },
  loadingText: {
    marginTop: 20,
    fontSize: 18,
    color: '#333',
  },
});
