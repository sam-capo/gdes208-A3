import {
    onValue,
    ref
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-database.js";

export function watchNamedRecords(database, path, list, status) {
    return onValue(
        ref(database, path),
        (snapshot) => {
            const records = snapshot.val() || {};
            list.replaceChildren();
            const names = Object.values(records).map((record) => {
                if (!record || typeof record.name !== "string" || !record.name.trim()) {
                    status.textContent = `A record in ${path} could not be displayed.`;
                    console.error(`Invalid record found in the ${path} list.`);
                    return null;
                }

                return record.name.trim();
            });

            if (names.includes(null)) return;

            names.sort((firstName, secondName) => firstName.localeCompare(secondName));
            list.replaceChildren();

            if (names.length === 0) {
                status.textContent = `No ${path} have been added yet.`;
                return;
            }

            for (const name of names) {
                const item = document.createElement("li");
                item.textContent = name;
                list.append(item);
            }
            status.textContent = "";
        },
        (error) => {
            status.textContent = `Could not load ${path}. Check the database read rules.`;
            console.error(`Firebase ${path} list read failed:`, error);
        }
    );
}
