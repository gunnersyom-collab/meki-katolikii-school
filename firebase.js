
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { getStorage } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";

// FIREBASE CONFIGURATION

const firebaseConfig = {
  apiKey: "AIzaSyD3HAIEmwmWbZ9-EqVWZEAICvYy6dfILIk",
  authDomain: "meki-catholic-high-school.firebaseapp.com",
  projectId: "meki-catholic-high-school",
  storageBucket: "meki-catholic-high-school.firebasestorage.app",
  messagingSenderId: "779876190197",
  appId: "1:779876190197:web:383fbe760bd0809831c2bc"
};

// INITIALIZE FIREBASE

const app = initializeApp(firebaseConfig);

// AUTHENTICATION

export const auth = getAuth(app);

// FIRESTORE DATABASE

export const db = getFirestore(app);

// FIREBASE STORAGE

export const storage = getStorage(app);

// DEFAULT EXPORT

export default app;
