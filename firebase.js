
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD3HAIEmwmWbZ9-EqVWZEAICvYy6dfILIk",
  authDomain: "meki-catholic-high-school.firebaseapp.com",
  projectId: "meki-catholic-high-school",
  storageBucket: "meki-catholic-high-school.firebasestorage.app",
  messagingSenderId: "779876190197",
  appId: "1:779876190197:web:383fbe760bd0809831c2bc"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const db = getFirestore(app);

export default app;
