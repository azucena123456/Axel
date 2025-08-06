// Axel/services/taskService.js
import { db, storage } from '../config/firebaseConfig';
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, where, getDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
// FileSystem no es necesario para la funcionalidad de Blob en web
import 'react-native-get-random-values'; // Importar para UUID en React Native
import { v4 as uuidv4 } from 'uuid'; // Para generar IDs únicos para las imágenes

/**
 * Servicio para interactuar con las tareas en Firebase Firestore y Storage.
 * Las tareas se almacenan en una subcolección 'tasks' dentro del documento del usuario.
 * Estructura: /users/{userId}/tasks/{taskId}
 */

/**
 * Añade una nueva tarea a Firestore o actualiza una existente.
 * @param {string} userId - ID del usuario actual.
 * @param {object} taskData - Datos de la tarea a añadir/actualizar.
 * @param {string} [taskId] - ID de la tarea si se está actualizando.
 * @returns {string} El ID de la tarea añadida/actualizada.
 */
export const addTask = async (userId, taskData, taskId = null) => {
  if (!userId) {
    console.error("Error: userId no proporcionado para addTask.");
    throw new Error("Usuario no autenticado.");
  }
  try {
    const userTasksCollectionRef = collection(db, `users/${userId}/tasks`);
    let docRef;
    if (taskId) {
      // Actualizar tarea existente
      docRef = doc(db, `users/${userId}/tasks`, taskId);
      await updateDoc(docRef, taskData);
      console.log("Tarea actualizada con ID: ", taskId);
      return taskId;
    } else {
      // Añadir nueva tarea
      docRef = await addDoc(userTasksCollectionRef, taskData);
      console.log("Tarea añadida con ID: ", docRef.id);
      return docRef.id;
    }
  } catch (e) {
    console.error("Error al añadir/actualizar documento: ", e);
    throw e;
  }
};

/**
 * Obtiene todas las tareas de un usuario desde Firestore.
 * @param {string} userId - ID del usuario actual.
 * @returns {Array<object>} Un array de objetos de tareas.
 */
export const getTasks = async (userId) => {
  if (!userId) {
    console.error("Error: userId no proporcionado para getTasks.");
    return [];
  }
  try {
    const userTasksCollectionRef = collection(db, `users/${userId}/tasks`);
    const q = query(userTasksCollectionRef); // Puedes añadir .orderBy('createdAt', 'desc') si quieres ordenar
    const querySnapshot = await getDocs(q);
    const tasks = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    return tasks;
  } catch (e) {
    console.error("Error al obtener documentos: ", e);
    throw e;
  }
};

/**
 * Obtiene una tarea específica por su ID.
 * @param {string} userId - ID del usuario.
 * @param {string} taskId - ID de la tarea.
 * @returns {object|null} El objeto de la tarea o null si no se encuentra.
 */
export const getTaskById = async (userId, taskId) => {
  if (!userId || !taskId) {
    console.error("Error: userId o taskId no proporcionado para getTaskById.");
    return null;
  }
  try {
    const taskDocRef = doc(db, `users/${userId}/tasks`, taskId);
    const taskSnapshot = await getDoc(taskDocRef);
    if (taskSnapshot.exists()) {
      return { id: taskSnapshot.id, ...taskSnapshot.data() };
    } else {
      console.log("No se encontró la tarea con ID:", taskId);
      return null;
    }
  } catch (e) {
    console.error("Error al obtener tarea por ID: ", e);
    throw e;
  }
};

/**
 * Actualiza una tarea existente en Firestore.
 * @param {string} userId - ID del usuario actual.
 * @param {string} taskId - ID de la tarea a actualizar.
 * @param {object} updatedData - Datos a actualizar en la tarea.
 */
export const updateTask = async (userId, taskId, updatedData) => {
  if (!userId || !taskId) {
    console.error("Error: userId o taskId no proporcionado para updateTask.");
    throw new Error("Datos incompletos para actualizar tarea.");
  }
  try {
    const taskDocRef = doc(db, `users/${userId}/tasks`, taskId);
    await updateDoc(taskDocRef, updatedData);
    console.log("Documento actualizado con ID: ", taskId);
  } catch (e) {
    console.error("Error al actualizar documento: ", e);
    throw e;
  }
};

/**
 * Elimina una tarea de Firestore.
 * @param {string} userId - ID del usuario actual.
 * @param {string} taskId - ID de la tarea a eliminar.
 */
export const deleteTask = async (userId, taskId) => {
  if (!userId || !taskId) {
    console.error("Error: userId o taskId no proporcionado para deleteTask.");
    throw new Error("Datos incompletos para eliminar tarea.");
  }
  try {
    // Opcional: Obtener la tarea para eliminar la imagen asociada de Storage
    const task = await getTaskById(userId, taskId);
    if (task && task.imageUrl) {
      await deleteImage(task.imageUrl);
    }

    const taskDocRef = doc(db, `users/${userId}/tasks`, taskId);
    await deleteDoc(taskDocRef);
    console.log("Documento eliminado con ID: ", taskId);
  } catch (e) {
    console.error("Error al eliminar documento: ", e);
    throw e;
  }
};

/**
 * Sube una imagen a Firebase Storage.
 * @param {string} uri - URI local de la imagen.
 * @param {string} userId - ID del usuario.
 * @returns {string} URL de descarga de la imagen subida.
 */
export const uploadImage = async (uri, userId) => {
  if (!userId) {
    console.error("Error: userId no proporcionado para uploadImage.");
    throw new Error("Usuario no autenticado.");
  }
  try {
    // Convertir URI a Blob
    // En web, `fetch` puede usarse para obtener el blob directamente de un URI de archivo local (si es un input de archivo)
    // En React Native, XMLHttpRequest se usa comúnmente para convertir file URI a blob.
    const blob = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onload = function () {
        resolve(xhr.response);
      };
      xhr.onerror = function (e) {
        console.error(e);
        reject(new TypeError("Network request failed"));
      };
      xhr.responseType = "blob";
      xhr.open("GET", uri, true);
      xhr.send(null);
    });

    // Crear referencia en Storage
    const imageRef = ref(storage, `images/${userId}/${uuidv4()}`); // Ruta: images/userId/uuid
    const snapshot = await uploadBytes(imageRef, blob);

    // Obtener URL de descarga
    const downloadURL = await getDownloadURL(snapshot.ref);
    console.log("Imagen subida, URL:", downloadURL);
    return downloadURL;
  } catch (error) {
    console.error("Error al subir imagen:", error);
    throw error;
  }
};

/**
 * Elimina una imagen de Firebase Storage usando su URL.
 * @param {string} imageUrl - URL de descarga de la imagen a eliminar.
 */
export const deleteImage = async (imageUrl) => {
  try {
    const imageRef = ref(storage, imageUrl);
    await deleteObject(imageRef);
    console.log("Imagen eliminada de Storage:", imageUrl);
  } catch (error) {
    // Si el error es que el archivo no existe, no lo consideramos un problema crítico
    if (error.code === 'storage/object-not-found') {
      console.warn("La imagen no se encontró en Storage, quizás ya fue eliminada:", imageUrl);
    } else {
      console.error("Error al eliminar imagen de Storage:", error);
      throw error;
    }
  }
};

