import {
  db
} from "./firebase.js";

import {
  collection,
  getDocs,
  query,
  where
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js";


let labels = [];

const grid =
  document.querySelector("#labelGrid");

const modal =
  document.querySelector("#labelModal");

const modalImage =
  document.querySelector("#labelModalImage");

const modalTitle =
  document.querySelector("#labelModalTitle");

const modalCategory =
  document.querySelector("#labelModalCategory");

const modalDescription =
  document.querySelector("#labelModalDescription");


function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function loadLabels() {
  if (!grid) {
    return;
  }


  try {
    const snapshot =
      await getDocs(
        query(
          collection(db, "labels"),
          where("visible", "==", true)
        )
      );


    labels =
      snapshot.docs.map(
        (item) => ({
          id: item.id,
          ...item.data()
        })
      );


    renderLabels();

  } catch (error) {
    console.error(
      "Could not load vintage labels:",
      error
    );


    grid.innerHTML = `
      <p>
        The label guide could not be loaded.
      </p>
    `;
  }
}

function renderLabels() {
  if (!grid) {
    return;
  }


  const sortedLabels =
    [...labels].sort(
      (a, b) =>
        a.name.localeCompare(b.name)
    );


  grid.innerHTML =
    sortedLabels
      .map(
        (label, index) => `
          <button
            class="label-card"
            type="button"
            data-label-index="${index}"
            aria-label="View ${escapeHtml(label.name)}"
          >
            <img
              src="${escapeHtml(label.image)}"
              alt="${escapeHtml(label.name)} label"
              loading="lazy"
            >
          </button>
        `
      )
      .join("");


  grid
    .querySelectorAll("[data-label-index]")
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          const label =
            sortedLabels[
              Number(
                button.dataset.labelIndex
              )
            ];

          openLabelModal(label);
        }
      );
    });
}


function openLabelModal(label) {
  if (
    !modal ||
    !label
  ) {
    return;
  }


  modalImage.src =
    label.image;

  modalImage.alt =
    `${label.name} label`;

  modalTitle.textContent =
    label.name;

  modalCategory.textContent =
    label.category;

  modalDescription.textContent =
    label.description;

  modal.hidden = false;

  document.body.style.overflow =
    "hidden";
}


function closeLabelModal() {
  if (!modal) {
    return;
  }


  modal.hidden = true;

  document.body.style.overflow =
    "";
}


document
  .querySelectorAll(
    "[data-close-label-modal]"
  )
  .forEach((button) => {
    button.addEventListener(
      "click",
      closeLabelModal
    );
  });


document.addEventListener(
  "keydown",
  (event) => {
    if (
      event.key === "Escape" &&
      modal &&
      !modal.hidden
    ) {
      closeLabelModal();
    }
  }
);


loadLabels();