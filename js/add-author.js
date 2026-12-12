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
const form = document.querySelector("#author-form");
const button = document.querySelector("#save-button");
const message = document.querySelector("#form-message");

guardAdminPage(() => {
    watchNamedRecords(
        database,
        "authors",
        document.querySelector("#authors-list"),
        document.querySelector("#authors-list-status")
    );
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    message.textContent = "";

    const name = new FormData(form).get("name").toString().trim();
    if (!name) {
        message.textContent = "Enter an author name.";
        button.disabled = false;
        return;
    }

    const authorRef = push(ref(database, "authors"));
    try {
        await set(authorRef, { id: authorRef.key, name });
        form.reset();
        message.textContent = "Author added.";
    } catch (error) {
        message.textContent = "Could not add the author. Check your database connection and rules.";
        console.error("Firebase author write failed:", error);
    } finally {
        button.disabled = false;
    }
});
