import {
    get,
    getDatabase,
    onValue,
    push,
    ref,
    set
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js";
import { firebaseApp } from "./firebase-config.js";
import { guardAdminPage } from "./admin-auth.js";

const database = getDatabase(firebaseApp);
const form = document.querySelector("#review-form");
const authorSearch = document.querySelector("#author-search");
const authorId = document.querySelector("#author-id");
const authorOptions = document.querySelector("#author-options");
const genreSearch = document.querySelector("#genre-search");
const genreOptions = document.querySelector("#genre-options");
const addGenreButton = document.querySelector("#add-genre-button");
const genreSearchStatus = document.querySelector("#genre-search-status");
const selectedGenresList = document.querySelector("#selected-genres");
const button = document.querySelector("#save-button");
const pageStatus = document.querySelector("[data-page-status]");
const message = document.querySelector("#form-message");
const dateInput = document.querySelector("#date");
const reviewIdInput = document.querySelector("#review-id");
const cancelEditButton = document.querySelector("#cancel-edit-button");
const reviewsEditList = document.querySelector("#reviews-edit-list");
const reviewsListStatus = document.querySelector("#reviews-list-status");
const authorIdsByName = new Map();
const genreIdsByName = new Map();
const genreNamesById = new Map();
const selectedGenreIds = new Set();
let authorRecords = {};
let genreRecords = {};
let reviewRecords = {};

const today = new Date();
today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
dateInput.value = today.toISOString().slice(0, 10);

function addAuthorSuggestions(snapshot) {
    const records = snapshot.exists() ? snapshot.val() : {};
    authorRecords = records;
    authorOptions.replaceChildren();
    authorIdsByName.clear();

    for (const [id, record] of Object.entries(records)) {
        if (!record || typeof record.name !== "string" || !record.name.trim()) {
            throw new Error(`Invalid record at ${snapshot.ref.child(id).toString()}`);
        }

        const option = document.createElement("option");
        option.value = record.name.trim();
        authorOptions.append(option);
        authorIdsByName.set(option.value.toLocaleLowerCase(), id);
    }

    return Object.keys(records).length;
}

function addGenreSuggestions(snapshot) {
    const records = snapshot.exists() ? snapshot.val() : {};
    genreRecords = records;
    genreOptions.replaceChildren();
    genreIdsByName.clear();
    genreNamesById.clear();

    for (const [id, record] of Object.entries(records)) {
        if (!record || typeof record.name !== "string" || !record.name.trim()) {
            throw new Error(`Invalid record at ${snapshot.ref.child(id).toString()}`);
        }

        const name = record.name.trim();
        const option = document.createElement("option");
        option.value = name;
        genreOptions.append(option);
        genreIdsByName.set(name.toLocaleLowerCase(), id);
        genreNamesById.set(id, name);
    }

    return Object.keys(records).length;
}

function addSelectedGenre(id) {
    const name = genreNamesById.get(id);
    if (!name || selectedGenreIds.has(id)) return false;

    selectedGenreIds.add(id);

    const item = document.createElement("li");
    const label = document.createElement("span");
    label.className = "genre-chip-label";
    label.textContent = name;

    const hiddenInput = document.createElement("input");
    hiddenInput.type = "hidden";
    hiddenInput.name = "genres";
    hiddenInput.value = id;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "genre-chip-remove";
    removeButton.setAttribute("aria-label", `Remove ${name}`);
    removeButton.textContent = "×";
    removeButton.addEventListener("click", () => {
        selectedGenreIds.delete(id);
        item.remove();
    });

    item.append(label, hiddenInput, removeButton);
    selectedGenresList.append(item);
    return true;
}

function addGenreFromSearch() {
    const name = genreSearch.value.trim();
    const id = genreIdsByName.get(name.toLocaleLowerCase());

    if (!id) {
        genreSearchStatus.textContent = "Choose a genre from the suggestions.";
        return;
    }

    if (!addSelectedGenre(id)) {
        genreSearchStatus.textContent = "That genre has already been added.";
        return;
    }

    genreSearch.value = "";
    genreSearchStatus.textContent = "";
    genreSearch.focus();
}

async function loadAuthorsAndGenres() {
    try {
        const [authors, genres] = await Promise.all([
            get(ref(database, "authors")),
            get(ref(database, "genres"))
        ]);
        const authorCount = addAuthorSuggestions(authors);
        const genreCount = addGenreSuggestions(genres);
        genreSearch.disabled = genreCount === 0;
        addGenreButton.disabled = genreCount === 0;
        watchReviews();

        if (authorCount === 0 || genreCount === 0) {
            const missing = [];
            if (authorCount === 0) missing.push("an author");
            if (genreCount === 0) missing.push("a genre");
            pageStatus.textContent = `Add ${missing.join(" and ")} before creating a review.`;
            button.disabled = true;
        } else {
            button.disabled = false;
        }
    } catch (error) {
        pageStatus.textContent = "Could not load authors and genres. Check your database connection and rules.";
        button.disabled = true;
        genreSearch.disabled = true;
        addGenreButton.disabled = true;
        console.error("Firebase author/genre read failed:", error);
    }
}

function formatDate(value) {
    if (typeof value !== "string" || !value) return "No date";
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
}

function resetReviewForm() {
    reviewIdInput.value = "";
    form.reset();
    selectedGenreIds.clear();
    selectedGenresList.replaceChildren();
    genreSearch.value = "";
    genreSearchStatus.textContent = "";
    const resetToday = new Date();
    resetToday.setMinutes(resetToday.getMinutes() - resetToday.getTimezoneOffset());
    dateInput.value = resetToday.toISOString().slice(0, 10);
    button.textContent = "Add review";
    cancelEditButton.hidden = true;
    document.querySelector("h1").textContent = "Add a Review";
}

function editReview(reviewId) {
    const review = reviewRecords[reviewId];
    if (!review) return;

    reviewIdInput.value = reviewId;
    document.querySelector("#title").value = typeof review.title === "string" ? review.title : "";
    document.querySelector("#review").value = typeof review.review === "string" ? review.review : "";
    document.querySelector("#rating").value = String(review.rating || "");
    dateInput.value = typeof review.date === "string" ? review.date : "";

    const author = authorRecords[review.author];
    authorSearch.value = author?.name || "";
    authorId.value = author ? review.author : "";

    selectedGenreIds.clear();
    selectedGenresList.replaceChildren();
    const genreIds = Array.isArray(review.genres) ? review.genres : [];
    genreIds.forEach((genreId) => addSelectedGenre(genreId));

    button.textContent = "Save changes";
    cancelEditButton.hidden = false;
    document.querySelector("h1").textContent = "Edit Review";
    message.textContent = "";
    form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function watchReviews() {
    onValue(
        ref(database, "reviews"),
        (snapshot) => {
            reviewRecords = snapshot.val() || {};
            const entries = Object.entries(reviewRecords).sort(([, first], [, second]) => {
                const firstDate = typeof first?.date === "string" ? first.date : "";
                const secondDate = typeof second?.date === "string" ? second.date : "";
                return secondDate.localeCompare(firstDate);
            });

            reviewsEditList.replaceChildren();
            if (entries.length === 0) {
                reviewsListStatus.textContent = "No reviews have been added yet.";
                return;
            }

            for (const [reviewId, review] of entries) {
                if (!review || typeof review.title !== "string") continue;

                const item = document.createElement("li");
                const details = document.createElement("div");
                const title = document.createElement("strong");
                title.textContent = review.title;
                const meta = document.createElement("span");
                const authorName = authorRecords[review.author]?.name || "Unknown author";
                meta.textContent = `${authorName} — ${formatDate(review.date)}`;
                details.append(title, meta);

                const editButton = document.createElement("button");
                editButton.type = "button";
                editButton.className = "review-edit-button";
                editButton.textContent = "Edit";
                editButton.addEventListener("click", () => editReview(reviewId));

                item.append(details, editButton);
                reviewsEditList.append(item);
            }
            reviewsListStatus.textContent = "";
        },
        (error) => {
            reviewsListStatus.textContent = "Could not load reviews.";
            console.error("Firebase reviews read failed:", error);
        }
    );
}

guardAdminPage(loadAuthorsAndGenres);

authorSearch.addEventListener("input", () => {
    authorId.value = authorIdsByName.get(authorSearch.value.trim().toLocaleLowerCase()) || "";
});

addGenreButton.addEventListener("click", addGenreFromSearch);
cancelEditButton.addEventListener("click", () => {
    resetReviewForm();
    message.textContent = "Editing cancelled.";
});

form.addEventListener("submit", async (event) => {
    if (document.activeElement === genreSearch) {
        event.preventDefault();
        addGenreFromSearch();
        return;
    }

    event.preventDefault();
    button.disabled = true;
    message.textContent = "";

    const formData = new FormData(form);
    const title = formData.get("title").toString().trim();
    const reviewText = formData.get("review").toString().trim();
    const genres = formData.getAll("genres").map(String);

    if (!title || !reviewText || !formData.get("author") || genres.length === 0) {
        message.textContent = "Choose an author from the suggestions and select at least one genre.";
        button.disabled = false;
        return;
    }

    const editingReviewId = reviewIdInput.value;
    const reviewRef = editingReviewId
        ? ref(database, `reviews/${editingReviewId}`)
        : push(ref(database, "reviews"));
    try {
        await set(reviewRef, {
            title,
            author: formData.get("author").toString(),
            genres,
            rating: Number(formData.get("rating")),
            review: reviewText,
            date: formData.get("date").toString()
        });
        resetReviewForm();
        message.textContent = editingReviewId ? "Review updated." : "Review added.";
    } catch (error) {
        message.textContent = editingReviewId
            ? "Could not update the review. Check your database connection and rules."
            : "Could not add the review. Check your database connection and rules.";
        console.error("Firebase review write failed:", error);
    } finally {
        button.disabled = false;
    }
});
