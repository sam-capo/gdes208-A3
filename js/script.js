import {
    getDatabase,
    onValue,
    ref
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js";
import { firebaseApp } from "./firebase-config.js";

const database = getDatabase(firebaseApp);
const reviewsList = document.querySelector("#reviews-list");
const reviewsStatus = document.querySelector("#reviews-status");
const data = {
    reviews: null,
    authors: null,
    genres: null
};

function formatReviewDate(value) {
    if (typeof value !== "string" || !value) return "";

    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
}

function getReviewTimestamp(review) {
    if (!review || typeof review.date !== "string" || !review.date) return -Infinity;

    const date = /^\d{4}-\d{2}-\d{2}$/.test(review.date)
        ? new Date(`${review.date}T00:00:00Z`)
        : new Date(review.date);
    return Number.isNaN(date.getTime()) ? -Infinity : date.getTime();
}

function renderReview(key, review) {
    if (!review || typeof review !== "object" || typeof review.title !== "string") {
        throw new Error(`Invalid review record: ${key}`);
    }

    const article = document.createElement("article");
    article.className = "review-box";

    const title = document.createElement("h2");
    title.textContent = review.title;
    article.append(title);

    const author = document.createElement("p");
    author.textContent = data.authors[review.author]?.name || "Unknown author";
    article.append(author);

    const rating = Number(review.rating);
    if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
        const stars = document.createElement("div");
        stars.className = "stars";
        stars.setAttribute("role", "img");
        stars.setAttribute("aria-label", `Rating: ${rating} out of 5 stars`);

        for (let index = 0; index < 5; index += 1) {
            const star = document.createElement("img");
            star.src = "imgs/star.svg";
            star.alt = "";
            if (index >= rating) star.classList.add("unfilled");
            stars.append(star);
        }

        article.append(stars);
    }

    const genreIds = Array.isArray(review.genres) ? review.genres : [];
    const genreNames = genreIds
        .map((id) => data.genres[id]?.name)
        .filter((name) => typeof name === "string");
    if (genreNames.length) {
        const genreList = document.createElement("ul");
        genreList.className = "favs";
        genreList.setAttribute("aria-label", "Genres");
        for (const name of genreNames) {
            const genre = document.createElement("li");
            genre.textContent = name;
            genreList.append(genre);
        }

        article.append(genreList);
    }

    if (typeof review.review === "string") {
        const reviewText = document.createElement("p");
        reviewText.className = "review-text";
        reviewText.textContent = review.review;
        article.append(reviewText);
    }

    const dateText = formatReviewDate(review.date);
    if (dateText) {
        const date = document.createElement("p");
        date.className = "review-date";
        date.textContent = dateText;
        article.append(date);
    }

    return article;
}

function displayReviews() {
    if (data.reviews === null || data.authors === null || data.genres === null) return;

    const reviews = Object.entries(data.reviews)
        .sort(([firstKey, firstReview], [secondKey, secondReview]) => {
            const dateDifference = getReviewTimestamp(secondReview) - getReviewTimestamp(firstReview);
            return dateDifference || secondKey.localeCompare(firstKey);
        });
    reviewsList.replaceChildren();

    if (reviews.length === 0) {
        reviewsStatus.textContent = "No reviews have been added yet.";
        return;
    }

    try {
        reviews.forEach(([key, review], index) => {
            reviewsList.append(renderReview(key, review));
            if (index < reviews.length - 1) {
                const divider = document.createElement("hr");
                divider.className = "review-divider";
                reviewsList.append(divider);
            }
        });
        reviewsStatus.textContent = "";
    } catch (error) {
        reviewsList.replaceChildren();
        reviewsStatus.textContent = "A review could not be displayed.";
        console.error("Review rendering failed:", error);
    }
}

for (const path of ["reviews", "authors", "genres"]) {
    onValue(
        ref(database, path),
        (snapshot) => {
            data[path] = snapshot.val() || {};
            displayReviews();
        },
        (error) => {
            reviewsStatus.textContent = "Reviews could not be loaded. Check the database read rules.";
            console.error(`Firebase ${path} read failed:`, error);
        }
    );
}