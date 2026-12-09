const labels = [
  {
    name: "Polly Flinders",
    image: "images/labels/polly-flinders.png",
    category: "Premium",
    description:
      "Known for beautifully detailed children's dresses, often featuring embroidery, smocking and traditional styling."
  },

  {
    name: "Youngland",
    image: "images/labels/youngland.png",
    category: "Mid-Premium",
    description:
      "A popular vintage childrenswear brand known for decorative dresses, playful prints and classic occasion styles."
  },

  {
    name: "Carter's",
    image: "images/labels/carters.png",
    category: "Standard",
    description:
      "A long-established children's clothing brand known for practical everyday pieces, babywear and traditional children's styles."
  }
];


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


renderLabels();