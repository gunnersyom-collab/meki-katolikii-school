
import { auth } from "../firebase.js";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

// HTML elements
const loginForm = document.getElementById("studentLoginForm");
const studentIdInput = document.getElementById("studentId");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

// Display messages
function showMessage(message, color = "red") {
  loginMessage.textContent = message;
  loginMessage.style.color = color;
}

// Convert Student ID into Firebase login email
function convertStudentIdToEmail(studentId) {
  const id = studentId.trim().toLowerCase();

  // Allow only safe Student ID characters
  if (!/^[a-z0-9._-]+$/.test(id)) {
    throw new Error(
      "Student ID must contain only letters, numbers, dots, underscores or hyphens."
    );
  }

  return `${id}@students.meki.school`;
}

// Check whether a student is already logged in
onAuthStateChanged(auth, (user) => {
  if (user) {
    window.location.replace("dashboard.html");
  }
});

// Student login
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const studentId = studentIdInput.value.trim();
  const password = passwordInput.value;

  if (!studentId || !password) {
    showMessage("Please enter your Student ID and password.");
    return;
  }

  let studentEmail;

  try {
    studentEmail = convertStudentIdToEmail(studentId);
  } catch (error) {
    showMessage(error.message);
    return;
  }

  loginButton.disabled = true;
  loginButton.textContent = "Logging in...";
  showMessage("Please wait...", "#0756a5");

  try {
    await signInWithEmailAndPassword(
      auth,
      studentEmail,
      password
    );

    showMessage("Login successful! Redirecting...", "green");

    window.location.replace("dashboard.html");

  } catch (error) {
    console.error("Student login error:", error);

    if (
      error.code === "auth/invalid-credential" ||
      error.code === "auth/user-not-found" ||
      error.code === "auth/wrong-password"
    ) {
      showMessage("Incorrect Student ID or password.");
    } else if (error.code === "auth/too-many-requests") {
      showMessage("Too many attempts. Please try again later.");
    } else if (error.code === "auth/network-request-failed") {
      showMessage("Network error. Please check your internet connection.");
    } else {
      showMessage("Login failed. Please try again.");
    }

  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Login";
  }
});
