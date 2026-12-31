
// ==========================================
// FEATHERS OF HOPE - FIREBASE
// ==========================================

// Importar Firebase
import { initializeApp } from
    "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

// Importar Authentication
import {
    getAuth,
    sendPasswordResetEmail,
    setPersistence,
    browserSessionPersistence,
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

// Importar Realtime Database
import {
    getDatabase,
    ref,
    set,
    get,
    update,
    onValue,
    remove,
    push,
    runTransaction
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";

// ==========================================
// CONFIGURACIÓN DEL PROYECTO
// ==========================================

const firebaseConfig = {
    apiKey: "AIzaSyA15ac9TqfHclIsazWrBmodTSaYMCI1Gk4",
    authDomain: "feathers-of-hope.firebaseapp.com",
    databaseURL: "https://feathers-of-hope-default-rtdb.firebaseio.com",
    projectId: "feathers-of-hope",
    storageBucket: "feathers-of-hope.firebasestorage.app",
    messagingSenderId: "224273667590",
    appId: "1:224273667590:web:16152f85ea393f48791587"
};

// ==========================================
// INICIALIZACIÓN
// ==========================================

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);
const googleProvider = new GoogleAuthProvider();

// ==========================================
// EXPORTAR FUNCIONES
// ==========================================

export {
    app,
    auth,
    sendPasswordResetEmail,
    setPersistence,
    browserSessionPersistence,
    database,
    googleProvider,
    signInWithEmailAndPassword,
    signInWithPopup,
    onAuthStateChanged,
    signOut,
    ref,
    set,
    get,
    update,
    onValue,
    remove,
    push,
    runTransaction
};

console.log("Feathers of Hope: Firebase inicializado.");
