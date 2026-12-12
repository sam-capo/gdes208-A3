import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import { firebaseApp } from "./firebase-config.js";

const form = document.querySelector("#login-form");
const button = document.querySelector("#login-button");
const message = document.querySelector("#login-message");
const auth = getAuth(firebaseApp);

onAuthStateChanged(auth, (user) => {
    if (user) {
        window.location.replace("admin.html");
    }
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    message.textContent = "";

    const formData = new FormData(form);
    try {
        await signInWithEmailAndPassword(
            auth,
            formData.get("email").toString().trim(),
            formData.get("password").toString()
        );
        window.location.replace("admin.html");
    } catch (error) {
        if (error.code === "auth/invalid-credential" || error.code === "auth/user-not-found") {
            message.textContent = "Email or password is incorrect.";
        } else if (error.code === "auth/too-many-requests") {
            message.textContent = "Too many attempts. Please try again later.";
        } else {
            message.textContent = "Unable to sign in. Check your connection and try again.";
        }
        button.disabled = false;
    }
});
