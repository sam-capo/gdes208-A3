import {
    getAuth,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import { firebaseApp } from "./firebase-config.js";

export function guardAdminPage(onAuthenticated = () => {}) {
    const auth = getAuth(firebaseApp);
    const pageStatus = document.querySelector("[data-page-status]");
    const signOutButton = document.querySelector("#sign-out-button");

    signOutButton.addEventListener("click", async () => {
        signOutButton.disabled = true;
        try {
            await signOut(auth);
            window.location.replace("login.html");
        } catch (error) {
            pageStatus.textContent = "Unable to sign out. Please try again.";
            signOutButton.disabled = false;
            console.error("Firebase sign-out failed:", error);
        }
    });

    onAuthStateChanged(
        auth,
        (user) => {
            if (!user) {
                window.location.replace("login.html");
                return;
            }

            pageStatus.textContent = `Signed in as ${user.email}.`;
            signOutButton.hidden = false;
            onAuthenticated();
        },
        (error) => {
            pageStatus.textContent = "Unable to verify your sign-in. Please reload the page.";
            console.error("Firebase auth state check failed:", error);
        }
    );
}
