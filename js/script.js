
"use strict";

// Shared application state and storage key.
const STORAGE_KEY = "lootSplitterState";

let loot = [];
let partySize = 1;

// Get the elements needed by the application.
const partySizeInput = document.getElementById("partySize");
const lootNameInput = document.getElementById("lootName");
const lootValueInput = document.getElementById("lootValue");
const lootQuantityInput = document.getElementById("lootQuantity");

const addLootBtn = document.getElementById("addLootBtn");
const splitLootBtn = document.getElementById("splitLootBtn");
const resetButton = document.getElementById("resetButton");

const partyError = document.getElementById("partyError");
const lootError = document.getElementById("lootError");

const noLootMessage = document.getElementById("noLootMessage");
const lootTable = document.getElementById("lootTable");
const lootRows = document.getElementById("lootRows");
const lootTotalRow = document.getElementById("lootTotalRow");
const totalLoot = document.getElementById("totalLoot");

const splitResults = document.getElementById("splitResults");
const splitTotal = document.getElementById("splitTotal");
const lootPerMember = document.getElementById("lootPerMember");
const perMemberRow = document.getElementById("perMemberRow");

// Check whether a party size is a positive whole number.
function isValidPartySize(value) {
    return Number.isInteger(value) && value >= 1;
}

// Save both parts of the application state under one key.
function saveState() {
    const state = {
        loot: loot,
        partySize: partySize
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Restore only valid saved information before rendering.
function restoreState() {
    try {
        const savedState = localStorage.getItem(STORAGE_KEY);

        if (savedState !== null) {
            const parsed = JSON.parse(savedState);

            if (
                parsed !== null &&
                typeof parsed === "object" &&
                !Array.isArray(parsed) &&
                Array.isArray(parsed.loot)
            ) {
                // Validate each item before adding it to memory.
                for (let i = 0; i < parsed.loot.length; i++) {
                    const item = parsed.loot[i];

                    if (
                        item !== null &&
                        typeof item === "object" &&
                        !Array.isArray(item) &&
                        typeof item.name === "string" &&
                        item.name.trim() !== "" &&
                        typeof item.value === "number" &&
                        Number.isFinite(item.value) &&
                        item.value >= 0 &&
                        Number.isInteger(item.quantity) &&
                        item.quantity >= 1
                    ) {
                        loot.push({
                            name: item.name.trim(),
                            value: item.value,
                            quantity: item.quantity
                        });
                    }
                }

                // Keep the default if the saved party size is invalid.
                if (isValidPartySize(parsed.partySize)) {
                    partySize = parsed.partySize;
                }
            }
        }
    } catch (error) {
        // Malformed JSON must not prevent the application from loading.
        loot = [];
        partySize = 1;
    }

    partySizeInput.value = partySize;
}

// Validate the input before changing application state.
function addLoot() {
    const name = lootNameInput.value.trim();
    const value = Number(lootValueInput.value);
    const quantity = Number(lootQuantityInput.value);

    lootError.textContent = "";

    if (name === "") {
        lootError.textContent = "Please enter a loot name.";
        return;
    }

    if (
        lootValueInput.value.trim() === "" ||
        !Number.isFinite(value) ||
        value < 0
    ) {
        lootError.textContent = "Please enter a valid nonnegative loot value.";
        return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
        lootError.textContent = "Quantity must be a whole number of at least 1.";
        return;
    }

    loot.push({
        name: name,
        value: value,
        quantity: quantity
    });

    // Persist the successful mutation before rendering.
    saveState();
    updateUI();

    lootNameInput.value = "";
    lootValueInput.value = "";
    lootQuantityInput.value = "1";
}

// Remove the selected item and save the updated state.
function removeLoot(index) {
    if (index >= 0 && index < loot.length) {
        loot.splice(index, 1);

        saveState();
        updateUI();
    }
}

// Invalid input must not overwrite the last valid party size.
function changePartySize() {
    const enteredSize = Number(partySizeInput.value);

    if (isValidPartySize(enteredSize)) {
        partySize = enteredSize;
        saveState();
    }

    updateUI();
}

// Centralize calculations, rendering, and visibility.
function updateUI() {
    let total = 0;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < loot.length; i++) {
        const item = loot[i];

        // Quantity determines the total value of each item.
        total += item.value * item.quantity;

        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = item.name;

        const valueCell = document.createElement("td");
        valueCell.textContent = "$" + item.value.toFixed(2);

        const quantityCell = document.createElement("td");
        quantityCell.textContent = item.quantity;

        const removeCell = document.createElement("td");
        const removeButton = document.createElement("button");

        removeButton.type = "button";
        removeButton.textContent = "Remove";
        removeButton.className = "remove-button";
        removeButton.setAttribute("aria-label", "Remove " + item.name);

        removeButton.addEventListener("click", function () {
            removeLoot(i);
        });

        removeCell.appendChild(removeButton);

        row.appendChild(nameCell);
        row.appendChild(valueCell);
        row.appendChild(quantityCell);
        row.appendChild(removeCell);

        fragment.appendChild(row);
    }

    // Replace the displayed rows together after the loop.
    lootRows.replaceChildren(fragment);

    totalLoot.textContent = total.toFixed(2);
    splitTotal.textContent = total.toFixed(2);

    const hasLoot = loot.length > 0;
    const enteredSize = Number(partySizeInput.value);
    const validPartySize = isValidPartySize(enteredSize);

    noLootMessage.classList.toggle("hidden", hasLoot);
    lootTable.classList.toggle("hidden", !hasLoot);
    lootTotalRow.classList.toggle("hidden", !hasLoot);
    splitResults.classList.toggle("hidden", !hasLoot);

    // Temporary invalid input hides the split result.
    if (validPartySize) {
        partyError.textContent = "";
    } else {
        partyError.textContent = "Party size must be a whole number of at least 1.";
    }

    const canSplit = hasLoot && validPartySize;

    splitLootBtn.disabled = !canSplit;
    perMemberRow.classList.toggle("hidden", !canSplit);

    if (canSplit) {
        lootPerMember.textContent = (total / enteredSize).toFixed(2);
    } else {
        lootPerMember.textContent = "0.00";
    }
}

// Clear both temporary memory and persistent storage.
function resetAll() {
    loot = [];
    partySize = 1;

    partySizeInput.value = "1";
    lootNameInput.value = "";
    lootValueInput.value = "";
    lootQuantityInput.value = "1";

    lootError.textContent = "";
    partyError.textContent = "";

    // Do not save here because reset must remove the storage key.
    localStorage.removeItem(STORAGE_KEY);

    updateUI();
}

// Register event listeners outside the HTML.
addLootBtn.addEventListener("click", addLoot);
partySizeInput.addEventListener("input", changePartySize);
splitLootBtn.addEventListener("click", updateUI);
resetButton.addEventListener("click", resetAll);

// Restore application state before the first render.
restoreState();
updateUI();
function syncToServer() {
    const payload = {
        studentId: "shyakaKalisa",
        state: {
            loot: loot,
            partySize: partySize
        }
    };

    const serverMessage = document.getElementById("serverMessage");

    fetch("https://goldtop.hopto.org/save/shyakaKalisa", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    })
    .then(response => {
        if (response.status !== 200 && response.status !== 304) {
            throw new Error("Request failed");
        }

        return response.json();
    })
    .then(data => {
        if (
            data.status === "saved" &&
            data.studentId === "shyakaKalisa"
        ) {
            serverMessage.textContent = "Successfully synced to server.";
        } else {
            serverMessage.textContent = "Server synchronization failed.";
        }
    })
    .catch(() => {
        serverMessage.textContent = "Unable to sync to server.";
    });
}

document.getElementById("syncButton")
    .addEventListener("click", syncToServer);
