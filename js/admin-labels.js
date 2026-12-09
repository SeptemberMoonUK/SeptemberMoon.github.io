import {
  auth,
  db
} from "./firebase.js";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js";


let labels = [];
let editingLabelId = null;


const $ = (selector) =>
  document.querySelector(selector);


function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function optimiseLabelImage(file) {
  if (file.type === "image/gif") {
    return file;
  }

  const bitmap =
    await createImageBitmap(file);

  const maxDimension =
    1000;

  const scale =
    Math.min(
      1,
      maxDimension /
        Math.max(
          bitmap.width,
          bitmap.height
        )
    );

  const width =
    Math.max(
      1,
      Math.round(
        bitmap.width * scale
      )
    );

  const height =
    Math.max(
      1,
      Math.round(
        bitmap.height * scale
      )
    );

  const canvas =
    document.createElement(
      "canvas"
    );

  canvas.width =
    width;

  canvas.height =
    height;

  const context =
    canvas.getContext("2d");

  if (!context) {
    bitmap.close?.();

    throw new Error(
      "Could not optimise the label image."
    );
  }

  context.drawImage(
    bitmap,
    0,
    0,
    width,
    height
  );

  bitmap.close?.();

  const blob =
    await new Promise(
      (resolve) => {
        canvas.toBlob(
          resolve,
          "image/webp",
          0.82
        );
      }
    );

  if (!blob) {
    throw new Error(
      "Could not optimise the label image."
    );
  }

  const originalName =
    file.name.replace(
      /\.[^.]+$/,
      ""
    );

  return new File(
    [blob],
    `${originalName}.webp`,
    {
      type: "image/webp",
      lastModified:
        Date.now()
    }
  );
}

async function uploadLabelImage(file) {
  const user =
    auth.currentUser;


  if (!user) {
    throw new Error(
      "You must be signed in to upload a label image."
    );
  }


  const optimisedFile =
    await optimiseLabelImage(file);


  const idToken =
    await user.getIdToken(true);


  const formData =
    new FormData();


  formData.append(
    "file",
    optimisedFile,
    optimisedFile.name
  );


  formData.append(
    "folder",
    "images/labels"
  );


  const response =
    await fetch(
      LABEL_IMAGE_UPLOAD_ENDPOINT,
      {
        method: "POST",

        headers: {
          "Authorization":
            `Bearer ${idToken}`
        },

        body:
          formData
      }
    );


  const result =
    await response.json();


  if (!response.ok) {
    throw new Error(
      result?.error ||
      "Could not upload the label image."
    );
  }


  if (!result.path) {
    throw new Error(
      "The uploaded image path was not returned."
    );
  }


  return result.path;
}

function showToast(
  message,
  isError = false
) {
  const toast =
    $("#toast");

  if (!toast) {
    return;
  }

  toast.textContent =
    message;

  toast.classList.toggle(
    "toast--error",
    isError
  );

  toast.classList.add(
    "is-visible"
  );

  clearTimeout(
    showToast.timer
  );

  showToast.timer =
    setTimeout(() => {
      toast.classList.remove(
        "is-visible"
      );
    }, 3000);
}


function createLabelDialog() {
  if ($("#labelDialog")) {
    return;
  }


  const dialog =
    document.createElement(
      "dialog"
    );

  dialog.id =
    "labelDialog";

  dialog.className =
    "product-dialog";


  dialog.innerHTML = `
    <form
      id="labelForm"
      class="product-form"
      method="dialog"
    >

      <div class="dialog-head">

        <div>
          <p class="eyebrow">
            Vintage Label Guide
          </p>

          <h2 id="labelDialogTitle">
            Add label
          </h2>
        </div>

        <button
          id="closeLabelDialog"
          class="icon-btn"
          type="button"
          aria-label="Close"
        >
          ×
        </button>

      </div>


      <div class="form-grid form-grid--2">

        <label
          class="field field--span-2"
        >
          <span>Brand name</span>

          <input
            id="labelName"
            type="text"
            maxlength="120"
            required
          >
        </label>


        <label
          class="field"
        >
          <span>Category</span>

          <select
            id="labelCategory"
            required
          >
            <option value="Standard">
              Standard
            </option>

            <option value="Mid-Premium">
              Mid-Premium
            </option>

            <option value="Premium">
              Premium
            </option>
          </select>
        </label>


        <label
          class="field"
        >
          <span>Visible</span>

          <label class="mini-toggle">
            <input
              id="labelVisible"
              type="checkbox"
              checked
            >

            <span>
              Show on website
            </span>
          </label>
        </label>


        <label
          class="field field--span-2"
        >
          <span>
            Label image path
          </span>

          <input
            id="labelImage"
            type="text"
            placeholder="images/labels/Bryan.png"
            required
          >

          <small>
            Example:
            images/labels/Bryan.png
          </small>
        </label>
        <label
  class="field field--span-2"
>
  <span>
    Upload label image
  </span>

  <input
    id="labelImageFile"
    type="file"
    accept="image/*"
  >

  <small>
    Images will be resized and optimised automatically.
  </small>
</label>


        <div
          class="image-preview-wrap field--span-2"
        >
          <img
            id="labelImagePreview"
            alt="Label preview"
            hidden
          >
        </div>


        <label
          class="field field--span-2"
        >
          <span>Description</span>

          <textarea
            id="labelDescription"
            rows="6"
            maxlength="1200"
            required
          ></textarea>
        </label>

      </div>


      <div class="dialog-actions">

        <button
          id="deleteLabel"
          class="admin-btn admin-btn--danger"
          type="button"
          hidden
        >
          Delete
        </button>

        <span class="dialog-spacer">
        </span>

        <button
          id="cancelLabel"
          class="admin-btn"
          type="button"
        >
          Cancel
        </button>

        <button
          id="saveLabel"
          class="admin-btn admin-btn--primary"
          type="submit"
        >
          Save label
        </button>

      </div>


      <p
        id="labelFormError"
        class="form-error"
        role="alert"
      ></p>

    </form>
  `;


  document.body.appendChild(
    dialog
  );


  $("#closeLabelDialog")
    .addEventListener(
      "click",
      () => dialog.close()
    );


  $("#cancelLabel")
    .addEventListener(
      "click",
      () => dialog.close()
    );


  $("#labelImage")
    .addEventListener(
      "input",
      updateImagePreview
    );

    $("#labelImageFile")
  .addEventListener(
    "change",
    () => {
      const file =
        $("#labelImageFile")
          .files[0];

      const preview =
        $("#labelImagePreview");

      if (!file) {
        updateImagePreview();
        return;
      }

      preview.src =
        URL.createObjectURL(file);

      preview.hidden =
        false;
    }
  );


  $("#labelForm")
    .addEventListener(
      "submit",
      saveLabel
    );


  $("#deleteLabel")
    .addEventListener(
      "click",
      deleteCurrentLabel
    );
}


function updateImagePreview() {
  const preview =
    $("#labelImagePreview");

  const value =
    $("#labelImage")
      .value
      .trim();


  if (!value) {
    preview.hidden = true;
    preview.removeAttribute(
      "src"
    );

    return;
  }


  preview.src =
    value;

  preview.hidden =
    false;
}


async function loadLabels() {
  const list =
    $("#labelsAdminList");


  if (!list) {
    return;
  }


  list.innerHTML = `
    <div class="empty-state">
      Loading labels…
    </div>
  `;


  try {
    const snapshot =
      await getDocs(
        collection(
          db,
          "labels"
        )
      );


    labels =
      snapshot.docs
        .map((item) => ({
          id: item.id,
          ...item.data()
        }))
        .sort(
          (a, b) =>
            String(
              a.name || ""
            ).localeCompare(
              String(
                b.name || ""
              ),
              undefined,
              {
                sensitivity: "base"
              }
            )
        );


    renderLabels();

  } catch (error) {
    console.error(
      "Could not load labels:",
      error
    );


    list.innerHTML = `
      <div class="empty-state">
        Could not load labels.
      </div>
    `;
  }
}


function renderLabels() {
  const list =
    $("#labelsAdminList");


  if (!list) {
    return;
  }


  if (!labels.length) {
    list.innerHTML = `
      <div class="empty-state">
        No vintage labels added yet.
      </div>
    `;

    return;
  }


  list.innerHTML =
    labels
      .map((label) => {

        const image =
          escapeHtml(
            label.image || ""
          );

        const visibility =
          label.visible === false
            ? "Hidden"
            : "Visible";


        return `
          <div class="label-admin-row">

            <div
              class="label-admin-row__image"
            >
              ${
                image
                  ? `
                    <img
                      src="${image}"
                      alt=""
                    >
                  `
                  : ""
              }
            </div>


            <div
              class="label-admin-row__main"
            >

              <strong>
                ${escapeHtml(
                  label.name ||
                  "Untitled"
                )}
              </strong>

              <div
                class="label-admin-row__meta"
              >
                <span>
                  ${escapeHtml(
                    label.category ||
                    "Standard"
                  )}
                </span>

                <span>
                  ${visibility}
                </span>
              </div>

            </div>


            <button
              class="admin-btn admin-btn--small"
              type="button"
              data-edit-label="${escapeHtml(
                label.id
              )}"
            >
              Edit
            </button>

          </div>
        `;
      })
      .join("");


  list
    .querySelectorAll(
      "[data-edit-label]"
    )
    .forEach((button) => {

      button.addEventListener(
        "click",
        () => {
          openLabelDialog(
            button.dataset.editLabel
          );
        }
      );

    });
}


function openLabelDialog(
  id = null
) {
  createLabelDialog();


  const dialog =
    $("#labelDialog");


  $("#labelForm")
    .reset();


  $("#labelFormError")
    .textContent = "";


  editingLabelId =
    id;


  const existing =
    id
      ? labels.find(
          (label) =>
            label.id === id
        )
      : null;


  $("#labelDialogTitle")
    .textContent =
      existing
        ? "Edit label"
        : "Add label";


  $("#deleteLabel")
    .hidden =
      !existing;


  if (existing) {

    $("#labelName").value =
      existing.name || "";


    $("#labelCategory").value =
      existing.category ||
      "Standard";


    $("#labelImage").value =
      existing.image || "";


    $("#labelDescription").value =
      existing.description || "";


    $("#labelVisible").checked =
      existing.visible !== false;

  } else {

    $("#labelCategory").value =
      "Standard";


    $("#labelVisible").checked =
      true;
  }


  updateImagePreview();


  dialog.showModal();
}


async function saveLabel(event) {
  event.preventDefault();


  const errorBox =
    $("#labelFormError");

  const saveButton =
    $("#saveLabel");


  errorBox.textContent =
    "";


  saveButton.disabled =
    true;

  saveButton.textContent =
    "Saving…";


  try {
    const name =
      $("#labelName")
        .value
        .trim();


    const description =
      $("#labelDescription")
        .value
        .trim();


    let image =
  $("#labelImage")
    .value
    .trim();


const imageFile =
  $("#labelImageFile")
    .files[0];


if (imageFile) {
  saveButton.textContent =
    "Uploading image…";


  image =
    await uploadLabelImage(
      imageFile
    );


  $("#labelImage").value =
    image;


  saveButton.textContent =
    "Saving label…";
}


    if (!name) {
      throw new Error(
        "Please enter a brand name."
      );
    }


    if (!image) {
      throw new Error(
        "Please enter an image path."
      );
    }


    if (!description) {
      throw new Error(
        "Please enter a description."
      );
    }


    const data = {
      name,

      image,

      description,

      category:
        $("#labelCategory")
          .value,

      visible:
        $("#labelVisible")
          .checked,

      updatedAt:
        serverTimestamp()
    };


    if (editingLabelId) {

      await updateDoc(
        doc(
          db,
          "labels",
          editingLabelId
        ),
        data
      );

    } else {

      await addDoc(
        collection(
          db,
          "labels"
        ),
        {
          ...data,

          createdAt:
            serverTimestamp()
        }
      );
    }


    $("#labelDialog")
      .close();


    await loadLabels();


    showToast(
      editingLabelId
        ? "Label updated."
        : "Label added."
    );


    editingLabelId =
      null;

  } catch (error) {

    errorBox.textContent =
      error?.message ||
      "Could not save label.";

  } finally {

    saveButton.disabled =
      false;

    saveButton.textContent =
      "Save label";
  }
}


async function deleteCurrentLabel() {
  if (!editingLabelId) {
    return;
  }


  const label =
    labels.find(
      (item) =>
        item.id ===
        editingLabelId
    );


  if (!label) {
    return;
  }


  const confirmed =
    confirm(
      `Delete “${label.name}”?`
    );


  if (!confirmed) {
    return;
  }


  try {
    await deleteDoc(
      doc(
        db,
        "labels",
        editingLabelId
      )
    );


    $("#labelDialog")
      .close();


    editingLabelId =
      null;


    await loadLabels();


    showToast(
      "Label deleted."
    );

  } catch (error) {

    showToast(
      "Could not delete label.",
      true
    );
  }
}


function injectStyles() {
  if (
    $("#labelAdminStyles")
  ) {
    return;
  }


  const style =
    document.createElement(
      "style"
    );


  style.id =
    "labelAdminStyles";


  style.textContent = `
    .label-admin-row {
      display: grid;
      grid-template-columns:
        90px minmax(0, 1fr) auto;
      align-items: center;
      gap: 1rem;

      padding: .9rem;
      margin-top: .75rem;

      border: 1px solid var(--line);
      border-radius: 12px;

      background: white;
    }


    .label-admin-row__image {
      width: 90px;
      height: 65px;

      display: grid;
      place-items: center;

      overflow: hidden;

      border-radius: 8px;

      background:
        rgba(185, 133, 52, .06);
    }


    .label-admin-row__image img {
      width: 100%;
      height: 100%;

      object-fit: contain;
    }


    .label-admin-row__main {
      min-width: 0;
    }


    .label-admin-row__main strong {
      display: block;

      margin-bottom: .3rem;
    }


    .label-admin-row__meta {
      display: flex;
      flex-wrap: wrap;
      gap: .45rem .8rem;

      font-size: .85rem;
      opacity: .7;
    }


    #labelImagePreview {
      width: 100%;
      height: 150px;

      object-fit: contain;
    }


    @media (max-width: 650px) {
      .label-admin-row {
        grid-template-columns:
          70px minmax(0, 1fr);
      }


      .label-admin-row > button {
        grid-column: 1 / -1;
      }


      .label-admin-row__image {
        width: 70px;
        height: 55px;
      }
    }
  `;


  document.head.appendChild(
    style
  );
}


$("#addLabel")
  ?.addEventListener(
    "click",
    () => {
      openLabelDialog();
    }
  );


injectStyles();
createLabelDialog();


onAuthStateChanged(
  auth,
  (user) => {

    if (user) {
      loadLabels();
    }

  }
);