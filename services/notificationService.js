// Axel/services/notificationService.js
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native'; // Importar Platform

/**
 * Servicio para gestionar las notificaciones locales de Expo.
 * Las notificaciones programadas son principalmente para plataformas nativas.
 * Las notificaciones web requieren un enfoque diferente (Service Workers, Push API).
 */

/**
 * Programa una notificación local.
 * @param {string} title - Título de la notificación.
 * @param {string} body - Cuerpo de la notificación.
 * @param {Date} date - Fecha y hora en que se debe mostrar la notificación.
 * @returns {string|null} El ID de la notificación programada o null si falla.
 */
export const scheduleNotification = async (title, body, date) => {
  if (Platform.OS === 'web') {
    console.warn("La programación de notificaciones directas no es compatible con la web de la misma manera que en móvil.");
    // Aquí se podría implementar una lógica para notificaciones web si fuera necesario
    // Ej: usando la Web Notification API o un servicio de push notifications.
    return null;
  }

  // Asegurarse de que la fecha sea en el futuro
  if (date.getTime() < Date.now()) {
    console.warn("La fecha de recordatorio es en el pasado. No se programará la notificación.");
    return null;
  }

  try {
    const trigger = date; // Objeto Date directamente como disparador

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: title,
        body: body,
        sound: true, // Reproducir sonido
      },
      trigger,
    });
    console.log("Notificación programada con ID:", notificationId);
    return notificationId;
  } catch (error) {
    console.error("Error al programar notificación:", error);
    return null;
  }
};

/**
 * Cancela una notificación programada.
 * @param {string} notificationId - El ID de la notificación a cancelar.
 */
export const cancelNotification = async (notificationId) => {
  if (Platform.OS === 'web') {
    console.warn("La cancelación de notificaciones programadas no es compatible con la web de la misma manera que en móvil.");
    return;
  }
  if (!notificationId) {
    console.log("No hay ID de notificación para cancelar.");
    return;
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
    console.log("Notificación cancelada con ID:", notificationId);
  } catch (error) {
    console.error("Error al cancelar notificación:", error);
  }
};

/**
 * Obtiene todas las notificaciones programadas (para depuración).
 * Solo para plataformas nativas.
 * @returns {Array<object>} Un array de notificaciones programadas.
 */
export const getAllScheduledNotifications = async () => {
  if (Platform.OS === 'web') {
    console.warn("Obtener todas las notificaciones programadas no es compatible con la web de la misma manera que en móvil.");
    return [];
  }
  try {
    const notifications = await Notifications.getAllScheduledNotificationsAsync();
    console.log("Notificaciones programadas:", notifications);
    return notifications;
  } catch (error) {
    console.error("Error al obtener notificaciones programadas:", error);
    return [];
  }
};

