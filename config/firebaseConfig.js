// Axel/config/firebaseConfig.js
import { initializeApp } from "firebase/app"
import { getAuth } from "firebase/auth"
import { getFirestore } from "firebase/firestore"
import { getStorage } from "firebase/storage"

/**
 * Configuración de Firebase para Axel
 * Proyecto: hotel-i37gnp
 */
const firebaseConfig = {
  apiKey: "AIzaSyDghEo7xDI-UUuV1deduR4kqrJCupoqsm0",
  authDomain: "hotel-i37gnp.firebaseapp.com",
  projectId: "hotel-i37gnp",
  storageBucket: "hotel-i37gnp.firebasestorage.app",
  messagingSenderId: "405899543587",
  appId: "1:405899543587:web:5405cbb86a491645dd1d96",
}

// Inicializar Firebase
const app = initializeApp(firebaseConfig)

// Exportar servicios de Firebase
export const auth = getAuth(app)
export const db = getFirestore(app)
export const storage = getStorage(app)

/**
 * Inicializa los servicios de Firebase
 */
export const initializeFirebase = async () => {
  try {
    console.log("🔥 Firebase inicializado correctamente para Axel")
    console.log("📊 Proyecto activo:", firebaseConfig.projectId)
    return app
  } catch (error) {
    console.error("❌ Error inicializando Firebase:", error)
    throw error
  }
}

export default app

