/**
 * Upload page controller
 * ----------------------
 * The upload flow:
 *   1. Validate the selected file with the shared helpers.
 *   2. Upload to notes/{user-id}/{note-id}/{file-name} with real progress.
 *   3. Save note metadata so the file appears in the public library.
 *   4. Remove the uploaded file if the database write fails.
 *
 * Supabase Storage JS does not expose XHR progress events, so the upload uses
 * the Storage REST endpoint with the signed-in user's access token. Supabase
 * policies still enforce the path, size and MIME type.
 */

import { getUserProfile } from "./auth.js";
import { createNote } from "./database.js";
import { getFriendlyErrorMessage } from "./errors.js";
import { formatFileSize } from "./notes.js";
import {
  MAX_FILE_SIZE,
  getFileTypeLabel,
  sanitiseFileName,
  validateNoteFile,
} from "./storage.js";
import {
  isSupabaseConfigured,
  supabaseAnonKey,
  supabaseUrl,
} from "./supabase-config.js";
import { getSupabase } from "./supabase.js";

const form = document.getElementById("upload-form");
const fileInput = document.getElementById("note-file");
const selectedFile = document.getElementById("selected-file");
const dropzone = document.querySelector(".dropzone");
const progress = document.getElementById("upload-progress");
const message = form?.querySelector("[data-form-message]");
const submitButton = form?.querySelector('button[type="submit"]');

function showMessage(text, type = "info") {
  if (!message) return;
  message.textContent = text;
  message.classList.add("is-visible");
  message.classList.remove("is-success");
  message.classList.toggle("is-error", type === "error");
}

function clearMessage() {
  if (!message) return;
  message.textContent = "";
  message.classList.remove("is-visible", "is-error", "is-success");
}

function setLoading(loading) {
  if (!submitButton) return;

  if (loading) {
    submitButton.dataset.originalLabel ||= submitButton.textContent;
    submitButton.textContent = "Publishing…";
    submitButton.disabled = true;
    submitButton.classList.add("is-loading");
    form?.setAttribute("aria-busy", "true");
  } else {
    submitButton.textContent = submitButton.dataset.originalLabel || "Publish notes";
    submitButton.disabled = false;
    submitButton.classList.remove("is-loading");
    form?.removeAttribute("aria-busy");
  }
}

function setProgress(percent) {
  if (!progress) return;
  progress.value = percent;
  progress.textContent = `${percent}%`;
  progress.classList.add("is-visible");
}

function hideProgress() {
  if (!progress) return;
  progress.classList.remove("is-visible");
  progress.value = 0;
  progress.textContent = "0%";
}

function showSelectedFile(file, result) {
  if (!selectedFile) return;

  selectedFile.classList.add("is-visible");
  selectedFile.classList.toggle("is-error", !result.valid);

  if (result.valid) {
    selectedFile.textContent = `${file.name} · ${formatFileSize(file.size)} · ready to upload`;
  } else {
    selectedFile.textContent = result.error;
  }
}

/** Upload with a real progress event using the Storage REST endpoint. */
function uploadFile(path, file, accessToken) {
  return new Promise((resolve, reject) => {
    const encodedPath = path
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/");
    const endpoint = `${supabaseUrl}/storage/v1/object/notes/${encodedPath}`;

    const xhr = new XMLHttpRequest();
    xhr.open("PUT", endpoint, true);
    xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
    xhr.setRequestHeader("apikey", supabaseAnonKey);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("cache-control", "3600");

    xhr.upload.addEventListener("progress", (event) => {
      if (!event.lengthComputable) return;
      const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
      setProgress(percent);
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        setProgress(100);
        resolve();
        return;
      }

      // Do not pass Storage's raw response into the UI. It can contain
      // internal paths and request identifiers.
      const error = new Error("Upload failed. Check the file and try again.");
      error.code = "app/upload";
      reject(error);
    });

    xhr.addEventListener("error", () =>
      reject(new Error("Network error during upload. Please try again."))
    );
    xhr.addEventListener("abort", () =>
      reject(new Error("Upload was cancelled."))
    );

    xhr.send(file);
  });
}

/* -------------------------------------------------------------------------- */
/* File selection                                                             */
/* -------------------------------------------------------------------------- */

fileInput?.addEventListener("change", () => {
  clearMessage();

  const file = fileInput.files?.[0];
  if (!file) {
    if (selectedFile) {
      selectedFile.textContent = "";
      selectedFile.classList.remove("is-visible", "is-error");
    }
    return;
  }

  const result = validateNoteFile(file);
  showSelectedFile(file, result);

  if (!result.valid) {
    fileInput.value = "";
  }
});

if (dropzone && fileInput) {
  ["dragenter", "dragover"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.add("is-dragging");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.remove("is-dragging");
    });
  });

  dropzone.addEventListener("drop", (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;

    const transfer = new DataTransfer();
    transfer.items.add(file);
    fileInput.files = transfer.files;
    fileInput.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

form?.querySelectorAll("input, select, textarea").forEach((field) => {
  if (field === fileInput) return;
  field.addEventListener("input", clearMessage);
  field.addEventListener("change", clearMessage);
});

/* -------------------------------------------------------------------------- */
/* Publish                                                                    */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Shelf item mode                                                             */
/* -------------------------------------------------------------------------- */

const shelfSelect = document.getElementById("item-shelf");
const itemFields = document.getElementById("item-fields");
const itemCategory = document.getElementById("item-category");
const itemPhoto = document.getElementById("item-photo");
const itemPhotoPreview = document.getElementById("item-photo-preview");
const itemPhotoSelected = document.getElementById("item-photo-selected");
const notesOnlyFields = [...document.querySelectorAll("[data-notes-only]")];

const CATEGORIES_BY_SHELF = {
  clothing: ["Tops", "Bottoms", "Outerwear / Hoodies", "Formal / Presentation", "Sports / Activewear", "Footwear", "Accessories"],
  stationery: [
    ["writing", "Writing Supplies"], ["paper", "Paper & Notebooks"], ["desk", "Desk Essentials"],
    ["correction", "Correction & Erasing"], ["storage", "Stationery Accessories"],
  ],
  "electronic-accessories": ["Chargers", "Cables", "Adapters", "Mice", "Keyboards", "Other accessories"],
  other: [
    ["everyday", "Everyday Essentials"], ["bags", "Bags & Carry"], ["home", "Home & Dorm"],
    ["sports", "Sports & Outdoors"], ["campus", "Campus Extras"],
  ],
  "reference-books": ["Computing", "Mathematics", "Engineering", "Business", "Other subjects"],
};

const titleField = document.getElementById("note-title");
const descriptionField = document.getElementById("note-description");
const DEFAULT_PLACEHOLDERS = {
  title: titleField?.placeholder || "",
  description: descriptionField?.placeholder || "",
};

/*
 * Example title / description placeholders for each shelf and category, so the
 * hints match whatever the student is sharing (a pencil for stationery, a mini
 * fan for electronics, and so on). Keys match the option values used above.
 */
const ITEM_PLACEHOLDERS = {
  clothing: {
    Tops: { title: "MMU Club T-Shirt, Size M", description: "Official club tee, worn twice. No stains or tears, print still crisp." },
    Bottoms: { title: "Black Formal Trousers, Size 32", description: "Black formal trousers for presentations. Slight wear at the hem, otherwise good." },
    "Outerwear / Hoodies": { title: "Navy Zip-Up Hoodie, Size L", description: "Warm zip-up hoodie, perfect for cold lecture halls. Drawstring intact." },
    "Formal / Presentation": { title: "White Presentation Shirt, Size M", description: "White long-sleeve shirt, ironed and ready for your next presentation." },
    "Sports / Activewear": { title: "Running Shorts with Pockets", description: "Light running shorts with zip pockets. Washed and in good condition." },
    Footwear: { title: "White Court Sneakers, Size 42", description: "White sneakers, cleaned recently. Soles still have plenty of grip." },
    Accessories: { title: "Canvas Tote Bag", description: "Plain canvas tote, fits a laptop and a couple of textbooks." },
  },
  stationery: {
    writing: { title: "Pencil Set with Sharpener", description: "A handful of HB pencils, barely sharpened, plus a small sharpener." },
    paper: { title: "A4 Grid Notebook, 80 pages", description: "Half-used grid notebook, about 30 pages left. No torn pages." },
    desk: { title: "Metal Desk Organiser, 3 Compartments", description: "Sturdy organiser for pens, clips and sticky notes. Fits a small dorm desk." },
    correction: { title: "Correction Tape, 5mm × 6m", description: "Two correction tape refills, still sealed in their packaging." },
    storage: { title: "Clear Pencil Case with Zip", description: "Transparent pencil case, handy for exams that require clear cases." },
  },
  "electronic-accessories": {
    Chargers: { title: "65W USB-C Laptop Charger", description: "65W GaN charger with USB-C output. Works for most laptops and phones." },
    Cables: { title: "USB-C to USB-C Cable, 1m", description: "Braided 1m USB-C cable. Fast charging works and data transfer is fine." },
    Adapters: { title: "USB-C to HDMI Adapter", description: "USB-C to HDMI adapter for presentations, projectors and external monitors." },
    Mice: { title: "Logitech Wireless Mouse", description: "Wireless mouse with USB receiver. Scroll wheel works, battery included." },
    Keyboards: { title: "Compact Mechanical Keyboard", description: "Tenkeyless mechanical keyboard with brown switches. Minor shine on keycaps." },
    "Other accessories": { title: "Mini Electric Fan, USB Powered", description: "Small USB desk fan with three speeds. Quiet and still works perfectly." },
  },
  other: {
    everyday: { title: "Reusable Water Bottle, 750ml", description: "Leak-proof water bottle, washed and ready for a new owner." },
    bags: { title: "Laptop Backpack, 15-inch", description: "Padded laptop compartment, all zips working. Light wear on the straps." },
    home: { title: "Bedside Lamp with Warm Bulb", description: "Compact bedside lamp with a warm bulb included. Great for dorm rooms." },
    sports: { title: "Badminton Racket", description: "Lightweight badminton racket, restrung last semester. Grip replaced." },
    campus: { title: "MMU Lanyard and Card Holder", description: "Lanyard with card holder, ideal for your student ID." },
  },
  "reference-books": {
    Computing: { title: "Introduction to Algorithms, 4th Edition", description: "Covers data structures and algorithm analysis. Notes in pencil inside." },
    Mathematics: { title: "Calculus: Early Transcendentals", description: "Standard calculus textbook with worked examples and exercise sets." },
    Engineering: { title: "Engineering Mechanics: Dynamics", description: "Used for dynamics. Cover is worn but all pages are intact." },
    Business: { title: "Principles of Marketing", description: "Core marketing text with case studies. Highlighted in a few chapters." },
    "Other subjects": { title: "Academic Writing Handbook", description: "Practical guide to essays, citations and presentations." },
  },
};

const SHELF_PLACEHOLDER_FALLBACK = {
  clothing: { title: "Hoodie, T-Shirt or Sneakers", description: "Say what it is, the size and how worn it is." },
  stationery: { title: "Pencil, Notebook or Desk Organiser", description: "Say what it is and how much is left or still works." },
  "electronic-accessories": { title: "Mini Electric Fan, Charger or Mouse", description: "Say what it is and whether it still works." },
  other: { title: "Water Bottle, Backpack or Lamp", description: "Say what it is and its condition." },
  "reference-books": { title: "Textbook Title, Edition", description: "Say the subject, edition and condition of the book." },
};

function updateItemPlaceholders() {
  const shelf = shelfSelect?.value || "";
  const isItem = Boolean(shelf && CATEGORIES_BY_SHELF[shelf]);
  const example = isItem
    ? ITEM_PLACEHOLDERS[shelf]?.[itemCategory?.value || ""] || SHELF_PLACEHOLDER_FALLBACK[shelf] || {}
    : {};

  if (titleField) titleField.placeholder = example.title || DEFAULT_PLACEHOLDERS.title;
  if (descriptionField) descriptionField.placeholder = example.description || DEFAULT_PLACEHOLDERS.description;
}

function fillItemCategories(shelf) {
  if (!itemCategory) return;
  const options = (CATEGORIES_BY_SHELF[shelf] || []).map((entry) =>
    Array.isArray(entry) ? { value: entry[0], label: entry[1] } : { value: entry, label: entry }
  );
  itemCategory.replaceChildren(new Option("Select a category", ""));
  for (const { value, label } of options) itemCategory.add(new Option(label, value));
}

function applyShelfMode() {
  const shelf = shelfSelect?.value || "";
  const isItem = Boolean(shelf);
  if (itemFields) itemFields.hidden = !isItem;
  if (itemCategory) itemCategory.required = isItem;
  for (const field of notesOnlyFields) {
    field.hidden = isItem;
    field.querySelectorAll("input, select").forEach((control) => {
      control.required = !isItem;
    });
  }
  if (isItem) fillItemCategories(shelf);
  updateItemPlaceholders();
}

itemCategory?.addEventListener("change", updateItemPlaceholders);

if (shelfSelect) {
  const preset = new URLSearchParams(window.location.search).get("shelf") || "";
  if (CATEGORIES_BY_SHELF[preset]) shelfSelect.value = preset;
  shelfSelect.addEventListener("change", applyShelfMode);
  applyShelfMode();
}

function validateItemPhoto(file) {
  if (!file) return { valid: true };
  const okType = ["image/jpeg", "image/png"].includes(file.type) || /\.(jpe?g|png)$/i.test(file.name);
  if (!okType) return { valid: false, error: "Photo must be a JPG or PNG image." };
  if (file.size > MAX_FILE_SIZE) return { valid: false, error: "Photo must be under 20 MB." };
  return { valid: true };
}

let previewObjectUrl = null;

function clearPhotoPreview() {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
  if (itemPhotoPreview) {
    itemPhotoPreview.removeAttribute("src");
    itemPhotoPreview.hidden = true;
  }
}

itemPhoto?.addEventListener("change", () => {
  clearMessage();
  const file = itemPhoto.files?.[0];
  if (!file) {
    clearPhotoPreview();
    itemPhotoSelected.classList.remove("is-visible", "is-error");
    itemPhotoSelected.textContent = "";
    return;
  }
  const result = validateItemPhoto(file);
  itemPhotoSelected.classList.add("is-visible");
  itemPhotoSelected.classList.toggle("is-error", !result.valid);
  if (!result.valid) {
    itemPhotoSelected.textContent = result.error;
    itemPhoto.value = "";
    clearPhotoPreview();
    return;
  }
  itemPhotoSelected.textContent = `${file.name} · ${formatFileSize(file.size)} · ready to upload`;
  clearPhotoPreview();
  previewObjectUrl = URL.createObjectURL(file);
  itemPhotoPreview.src = previewObjectUrl;
  itemPhotoPreview.alt = `Preview of ${file.name}`;
  itemPhotoPreview.hidden = false;
});

/* -------------------------------------------------------------------------- */
/* Publish                                                                     */
/* -------------------------------------------------------------------------- */

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearMessage();
  hideProgress();

  if (!isSupabaseConfigured) {
    showMessage(
      "Supabase is not configured yet. Paste your project URL and anon key into js/supabase-config.js, then reload the page.",
      "error"
    );
    return;
  }

  const data = new FormData(form);
  const shelf = String(data.get("shelf") || "").trim();
  const title = String(data.get("title") || "").trim();
  const subject = String(data.get("subject") || "").trim();
  const faculty = String(data.get("faculty") || "");
  const year = String(data.get("year") || "");
  const description = String(data.get("description") || "").trim();
  const file = fileInput?.files?.[0];
  const isItem = Boolean(shelf && CATEGORIES_BY_SHELF[shelf]);

  if (title.length < 5 || title.length > 100) {
    showMessage("Use a title between 5 and 100 characters.", "error");
    return;
  }
  if (description.length < 10 || description.length > 500) {
    showMessage("Write a description between 10 and 500 characters.", "error");
    return;
  }

  let category = "";
  let photoFile = null;
  if (isItem) {
    category = String(data.get("itemCategory") || "").trim();
    if (!category) {
      showMessage("Choose a category for your item.", "error");
      return;
    }
    photoFile = itemPhoto?.files?.[0] || null;
    const photoResult = validateItemPhoto(photoFile);
    if (!photoResult.valid) {
      showMessage(photoResult.error, "error");
      return;
    }
  } else {
    if (subject.length < 2 || subject.length > 60) {
      showMessage("Use a subject between 2 and 60 characters.", "error");
      return;
    }
    if (!faculty || !year) {
      showMessage("Choose a faculty and a year.", "error");
      return;
    }
    const fileResult = validateNoteFile(file);
    if (!fileResult.valid) {
      showMessage(fileResult.error, "error");
      return;
    }
  }

  setLoading(true);
  setProgress(0);

  let uploadedPath = null;

  try {
    const supabase = await getSupabase();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      const error = new Error("Your session has ended. Please log in again.");
      error.code = "app/session";
      throw error;
    }

    const user = session.user;

    let uploaderName =
      user.user_metadata?.full_name ||
      String(user.email || "").split("@")[0] ||
      "Student";

    try {
      const profile = await getUserProfile(user);
      if (profile?.name) uploaderName = profile.name;
    } catch {
      // Auth metadata is a good enough fallback.
    }

    if (uploaderName.length < 2) uploaderName = "Student";
    uploaderName = uploaderName.slice(0, 80);

    if (isItem) {
      const itemId = crypto.randomUUID();
      let imageUrl = null;

      if (photoFile) {
        const safePhoto = sanitiseFileName(photoFile.name) || "photo.jpg";
        uploadedPath = `notes/${user.id}/${itemId}/${safePhoto}`;
        await uploadFile(uploadedPath, photoFile, session.access_token);
        const { data: publicData } = supabase.storage
          .from("notes")
          .getPublicUrl(uploadedPath);
        if (!publicData?.publicUrl) {
          const error = new Error("Could not build a public photo URL. Check the notes bucket.");
          error.code = "app/config";
          throw error;
        }
        imageUrl = publicData.publicUrl;
      }

      const { error: insertError } = await supabase.from("items").insert({
        id: itemId,
        shelf,
        category,
        title,
        description,
        details: null,
        condition: String(data.get("itemCondition") || "") || null,
        availability: String(data.get("itemAvailability") || "free"),
        size: String(data.get("itemSize") || "") || null,
        campus: String(data.get("itemCampus") || "") || null,
        pickup: String(data.get("itemPickup") || "").trim() || null,
        wanted: String(data.get("itemWanted") || "").trim() || null,
        status: "Available",
        image_url: imageUrl,
        user_id: user.id,
        uploader_name: uploaderName,
      });
      if (insertError) throw insertError;

      showMessage("Your item is live on the shelf. Taking you there…", "success");
      window.location.assign(`${shelf}.html?published=1`);
      return;
    }

    const fileResult = validateNoteFile(file);
    const noteId = crypto.randomUUID();
    const safeName = sanitiseFileName(file.name) || `note.${fileResult.extension}`;
    const path = `notes/${user.id}/${noteId}/${safeName}`;

    uploadedPath = path;

    await uploadFile(path, file, session.access_token);

    const { data: publicData } = supabase.storage
      .from("notes")
      .getPublicUrl(path);

    if (!publicData?.publicUrl) {
      const error = new Error("Could not build a public file URL. Check the notes bucket.");
      error.code = "app/config";
      throw error;
    }

    await createNote({
      id: noteId,
      title,
      subject,
      faculty,
      year,
      description,
      file_url: publicData.publicUrl,
      file_type: getFileTypeLabel(file.name),
      file_size: file.size,
      uploader_id: user.id,
      uploader_name: uploaderName,
    });

    showMessage("Your note is live in the library. Taking you there…", "success");
    window.location.assign("browse.html?published=1");
  } catch (error) {
    console.error("Upload failed:", error);

    // Do not leave an orphaned file if the database write failed.
    if (uploadedPath && !String(error?.message || "").includes("session has ended")) {
      try {
        const supabase = await getSupabase();
        await supabase.storage.from("notes").remove([uploadedPath]);
      } catch (cleanupError) {
        console.warn("Could not remove the orphaned file:", cleanupError);
      }
    }

    showMessage(getFriendlyErrorMessage(error, "Upload failed. Please try again."), "error");
    setLoading(false);
    hideProgress();
  }
});
