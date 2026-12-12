import {
    getDatabase,
    push,
    ref,
    set
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js";
import { firebaseApp } from "./firebase-config.js";
import { guardAdminPage } from "./admin-auth.js";
import { watchNamedRecords } from "./admin-record-list.js";

const database = getDatabase(firebaseApp);
const form = document.querySelector("#genre-form");
const button = document.querySelector("#save-button");
const message = document.querySelector("#form-message");

guardAdminPage(() => {
    watchNamedRecords(
        database,
        "genres",
        document.querySelector("#genres-list"),
        document.querySelector("#genres-list-status")
    );
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    message.textContent = "";

    const name = new FormData(form).get("name").toString().trim();
    if (!name) {
        message.textContent = "Enter a genre name.";
        button.disabled = false;
        return;
    }

    const genreRef = push(ref(database, "genres"));
    try {
        await set(genreRef, { id: genreRef.key, name });
        form.reset();
        message.textContent = "Genre added.";
    } catch (error) {
        message.textContent = "Could not add the genre. Check your database connection and rules.";
        console.error("Firebase genre write failed:", error);
    } finally {
        button.disabled = false;
    }
});
