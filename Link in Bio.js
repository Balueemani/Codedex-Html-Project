const STORAGE_KEY = "linknest-profile-v1";
const defaults = {
  name: "Your Name",
  headline: "",
  location: "",
  bio: "A little about me goes here. Find all my favorite places around the web below.",
  coverFit: "stretch",
  links: [
    { title: "My website", url: "https://example.com" },
    { title: "Instagram", url: "https://instagram.com" },
    { title: "YouTube", url: "https://youtube.com" }
  ]
};
const $ = (selector, root = document) => root.querySelector(selector);
const linkList = $("#linkList");
const editorDialog = $("#editorDialog");
const linkEditorList = $("#linkEditorList");
let profile;

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  profile = saved && typeof saved === "object" ? {
    name: String(saved.name || defaults.name),
    headline: String(saved.headline || ""),
    location: String(saved.location || ""),
    bio: String(saved.bio || ""),
    photo: typeof saved.photo === "string" ? saved.photo : "",
    coverPhoto: typeof saved.coverPhoto === "string" ? saved.coverPhoto : "",
    coverFit: ["stretch", "contain", "cover"].includes(saved.coverFit) ? saved.coverFit : "stretch",
    brandPhoto: typeof saved.brandPhoto === "string" ? saved.brandPhoto : "",
    links: Array.isArray(saved.links) ? saved.links : []
  } : JSON.parse(JSON.stringify(defaults));
} catch {
  profile = JSON.parse(JSON.stringify(defaults));
}

function initials(name) {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join("") || "YN";
}
function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}
function iconFor(title) {
  const text = title.toLowerCase();
  if (text.includes("instagram")) return "◎";
  if (text.includes("youtube")) return "▶";
  if (text.includes("whatsapp")) return "◔";
  if (text.includes("mail") || text.includes("email")) return "✉";
  if (text.includes("shop") || text.includes("store")) return "▣";
  return "↗";
}
function compressPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, 512 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.onerror = reject;
      image.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
function renderProfile() {
  $("#profileName").textContent = profile.name;
  $("#profileBio").textContent = profile.bio;
  $("#profileHeadline").textContent = profile.headline;
  $("#profileHeadline").hidden = !profile.headline;
  $("#profileLocation").textContent = profile.location;
  $("#profileLocation").hidden = !profile.location;
  const avatar = $("#avatar");
  avatar.textContent = profile.photo ? "" : initials(profile.name);
  avatar.style.backgroundImage = profile.photo ? "url('" + profile.photo + "')" : "";
  avatar.classList.toggle("has-photo", Boolean(profile.photo));
  const cover = $("#cover");
  cover.style.backgroundImage = profile.coverPhoto ? 'url("' + profile.coverPhoto + '")' : "";
  const coverSizes = { stretch: "100% 100%", contain: "contain", cover: "cover" };
  cover.style.backgroundSize = profile.coverPhoto ? (coverSizes[profile.coverFit] || coverSizes.stretch) : "cover";
  cover.classList.toggle("has-custom-image", Boolean(profile.coverPhoto));
  const brandIcon = $("#brandIcon");
  brandIcon.textContent = profile.brandPhoto ? "" : "L";
  brandIcon.style.backgroundImage = profile.brandPhoto ? 'url("' + profile.brandPhoto + '")' : "";
  brandIcon.classList.toggle("has-image", Boolean(profile.brandPhoto));
  $(".brand-area").classList.toggle("has-custom-image", Boolean(profile.brandPhoto));
  $(".avatar-container").classList.toggle("has-custom-image", Boolean(profile.photo));
  linkList.replaceChildren();
  const validLinks = profile.links.filter(link => link.title.trim() && safeUrl(link.url));
  validLinks.forEach(link => {
    const anchor = document.createElement("a");
    anchor.className = "bio-link";
    anchor.href = safeUrl(link.url);
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    const icon = document.createElement("span");
    icon.className = "link-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = iconFor(link.title);
    const copy = document.createElement("span");
    copy.className = "link-copy";
    const title = document.createElement("span");
    title.className = "link-title";
    title.textContent = link.title;
    const url = document.createElement("span");
    url.className = "link-url";
    url.textContent = safeUrl(link.url).replace(/^https?:\/\//, "").replace(/\/$/, "");
    copy.append(title, url);
    const arrow = document.createElement("span");
    arrow.className = "link-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    anchor.append(icon, copy, arrow);
    linkList.append(anchor);
  });
  $("#linkCount").textContent = validLinks.length + (validLinks.length === 1 ? " link" : " links");
  $("#addFirstLink").classList.toggle("visible", validLinks.length === 0);
}
function renderEditorLinks() {
  linkEditorList.replaceChildren();
  if (!profile.links.length) {
    const empty = document.createElement("div");
    empty.className = "empty-editor";
    empty.textContent = "No links yet. Add one to get started.";
    linkEditorList.append(empty);
    return;
  }
  profile.links.forEach((link, index) => {
    const row = document.createElement("div");
    row.className = "link-editor-row";
    const title = document.createElement("input");
    title.type = "text";
    title.maxLength = 60;
    title.placeholder = "Link title";
    title.value = link.title;
    title.setAttribute("aria-label", "Link " + (index + 1) + " title");
    const url = document.createElement("input");
    url.type = "url";
    url.placeholder = "https://example.com";
    url.value = link.url;
    url.setAttribute("aria-label", "Link " + (index + 1) + " URL");
    const remove = document.createElement("button");
    remove.className = "remove-link";
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove link " + (index + 1));
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      profile.links.splice(index, 1);
      renderEditorLinks();
    });
    row.append(title, url, remove);
    linkEditorList.append(row);
  });
}
function openEditor() {
  $("#nameInput").value = profile.name;
  $("#headlineInput").value = profile.headline;
  $("#locationInput").value = profile.location;
  $("#bioInput").value = profile.bio;
  renderEditorLinks();
  editorDialog.showModal();
}
function saveImageChange(key, image) {
  profile[key] = image;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch { /* Keep the selected image for this visit. */ }
  renderProfile();
}
function bindImagePicker(inputSelector, profileKey) {
  const input = $(inputSelector);
  input.addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.type.startsWith("image/")) {
      try { saveImageChange(profileKey, await compressPhoto(file)); }
      catch { /* Keep the current image if this file cannot be read. */ }
    }
    input.value = "";
  });
}
bindImagePicker("#photoInput", "photo");
bindImagePicker("#coverInput", "coverPhoto");
bindImagePicker("#brandInput", "brandPhoto");
$("#removePhoto").addEventListener("click", () => saveImageChange("photo", ""));
$("#removeCover").addEventListener("click", () => saveImageChange("coverPhoto", ""));
$("#removeBrand").addEventListener("click", () => saveImageChange("brandPhoto", ""));
const coverEditDialog = $("#coverEditDialog");
$("#editCoverSettings").addEventListener("click", () => {
  $("#coverFitInput").value = profile.coverFit || "stretch";
  coverEditDialog.showModal();
});
$("#closeCoverEdit").addEventListener("click", () => coverEditDialog.close());
$("#cancelCoverEdit").addEventListener("click", () => coverEditDialog.close());
$("#coverEditForm").addEventListener("submit", event => {
  event.preventDefault();
  profile.coverFit = $("#coverFitInput").value;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch { /* Keep the change for this visit. */ }
  renderProfile();
  coverEditDialog.close();
});$("#editProfileImage").addEventListener("click", () => $("#photoInput").click());
$("#editCoverImage").addEventListener("click", () => $("#coverInput").click());
$("#editBrandImage").addEventListener("click", () => $("#brandInput").click());
$("#openEditor").addEventListener("click", openEditor);
$("#addFirstLink").addEventListener("click", openEditor);
$("#closeEditor").addEventListener("click", () => editorDialog.close());
$("#cancelEditor").addEventListener("click", () => editorDialog.close());
$("#addLink").addEventListener("click", () => {
  profile.links.push({ title: "", url: "" });
  renderEditorLinks();
  linkEditorList.lastElementChild?.querySelector("input")?.focus();
});
$("#editorForm").addEventListener("submit", event => {
  event.preventDefault();
  const links = [...linkEditorList.querySelectorAll(".link-editor-row")].map(row => {
    const fields = row.querySelectorAll("input");
    return { title: fields[0].value.trim(), url: fields[1].value.trim() };
  }).filter(link => link.title && safeUrl(link.url));
  profile = {
    name: $("#nameInput").value.trim() || defaults.name,
    headline: $("#headlineInput").value.trim(),
    location: $("#locationInput").value.trim(),
    bio: $("#bioInput").value.trim(),
    photo: profile.photo,
    coverPhoto: profile.coverPhoto,
    coverFit: profile.coverFit || "stretch",
    brandPhoto: profile.brandPhoto,
    links
  };
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch { /* Works for this visit if storage is unavailable. */ }
  renderProfile();
  editorDialog.close();
});
renderProfile();
const hotelWallpapers = ["lobby", "glass", "coastal", "artdeco"];
let hotelWallpaperIndex = 0;
function applyHotelWallpaper() {
  document.body.dataset.hotelWallpaper = hotelWallpapers[hotelWallpaperIndex];
}
applyHotelWallpaper();
window.setInterval(() => {
  hotelWallpaperIndex = (hotelWallpaperIndex + 1) % hotelWallpapers.length;
  applyHotelWallpaper();
}, 60000);