
import { auth, db } from "../firebase.js";

import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const form = document.getElementById("familyLoginForm");
const message = document.getElementById("message");
const loginButton = form.querySelector(".login-btn");

function showMessage(text, type = "error") {
  message.className = `message ${type}`;
  message.textContent = text;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  loginButton.disabled = true;
  loginButton.textContent = "Signing in...";

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const user = result.user;

    const familyRef = doc(db, "families", user.uid);
    const familySnapshot = await getDoc(familyRef);

    if (!familySnapshot.exists()) {
      await signOut(auth);

      showMessage(
        "Family account was not found. Please contact school administration."
      );

      return;
    }

    const familyData = familySnapshot.data();

    if (familyData.role !== "family") {
      await signOut(auth);

      showMessage("This account does not have family access.");
      return;
    }

    if (familyData.active === false) {
      await signOut(auth);

      showMessage("Your family account is inactive.");
      return;
    }

    window.location.href = "dashboard.html";

  } catch (error) {
    console.error("Family login error:", error);

    showMessage(
      "Login failed. Please check your email and password."
    );

  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Sign In";
  }
});

// Password recovery
document.getElementById("forgotPassword")
  .addEventListener("click", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();

    if (!email) {
      showMessage("Please enter your email address first.");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);

      showMessage(
        "Password reset instructions have been sent if the account exists.",
        "success"
      );

    } catch (error) {
      console.error("Password reset error:", error);

      showMessage("Could not process your password reset request.");
    }
  });
