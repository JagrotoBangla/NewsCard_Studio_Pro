
"use strict";

// ==========================================
// NEWS CARD STUDIO PRO
// Complete app.js
// ==========================================

const $ = id => document.getElementById(id);

const S = {
  template: "editorial",
  size: "portrait",
  fit: "cover",
  photo: null,
  logo: null,
  brands: []
};

const card = $("card");
const img = $("pvPhoto");

const BRAND_STORAGE = "ncs_saved_brands_v2";
const WORKER_STORAGE = "ncs_worker";

const DEFAULT_WORKER =
  "https://news-card-importer.ameliaruby493.workers.dev";

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function value(id, fallback = "") {
  return $(id) ? $(id).value : fallback;
}

function setValue(id, val) {
  if ($(id)) $(id).value = val ?? "";
}

function setText(id, val) {
  if ($(id)) $(id).textContent = val ?? "";
}

function checked(id) {
  return !!($(id) && $(id).checked);
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);

    reader.onerror = () =>
      reject(new Error("ফাইল পড়া যায়নি"));

    reader.readAsDataURL(file);
  });
}

function waitForImage(image) {
  return new Promise((resolve, reject) => {
    if (!image) {
      reject(new Error("ছবি পাওয়া যায়নি"));
      return;
    }

    if (image.complete && image.naturalWidth > 0) {
      resolve();
      return;
    }

    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("ছবি লোড হতে সময় শেষ হয়েছে"));
    }, 30000);

    function cleanup() {
      clearTimeout(timeout);
      image.removeEventListener("load", success);
      image.removeEventListener("error", failure);
    }

    function success() {
      cleanup();
      resolve();
    }

    function failure() {
      cleanup();
      reject(new Error("ছবি লোড হয়নি"));
    }

    image.addEventListener("load", success);
    image.addEventListener("error", failure);
  });
}

function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function getWorker() {
  let endpoint = localStorage.getItem(WORKER_STORAGE);

  if (!endpoint) {
    endpoint = prompt(
      "Cloudflare Worker URL দিন:",
      DEFAULT_WORKER
    );
  }

  if (!endpoint) return null;

  endpoint = endpoint.trim().replace(/\/+$/, "");

  try {
    const parsed = new URL(endpoint);

    if (parsed.protocol !== "https:") {
      alert("Worker URL অবশ্যই HTTPS হতে হবে।");
      return null;
    }
  } catch {
    alert("সঠিক Worker URL দিন।");
    return null;
  }

  localStorage.setItem(WORKER_STORAGE, endpoint);

  return endpoint;
}

function setStatus(message) {
  setText("status", "● " + message);
}

// ==========================================
// PREVIEW UPDATE
// ==========================================

function update() {
  if (!card || !img) return;

  // প্রধান ছবি
  if (S.photo) {
    img.removeAttribute("crossorigin");

    if (img.getAttribute("src") !== S.photo) {
      img.src = S.photo;
    }

    img.style.display = "block";

    if ($("emptyPhoto")) {
      $("emptyPhoto").style.display = "none";
    }

    img.style.objectFit = S.fit;
    img.style.objectPosition =
      "center " + value("pos", "50") + "%";

    img.style.transform =
      "scale(" + Number(value("zoom", "100")) / 100 + ")";
  } else {
    img.style.display = "none";

    if ($("emptyPhoto")) {
      $("emptyPhoto").style.display = "flex";
    }
  }

  // পত্রিকার লোগো
  const logoSlot = $("logoSlot");

  if (logoSlot) {
    logoSlot.replaceChildren();

    if (S.logo && checked("showLogo")) {
      const logoImage = document.createElement("img");

      logoImage.src = S.logo;
      logoImage.alt = "পত্রিকার লোগো";
      logoImage.style.maxWidth = "100%";
      logoImage.style.maxHeight = "100%";
      logoImage.style.objectFit = "contain";

      logoSlot.appendChild(logoImage);
    } else {
      const placeholder = document.createElement("b");

      placeholder.className = "placeholder";
      placeholder.textContent = "LOGO";

      logoSlot.appendChild(placeholder);
    }
  }

  // পত্রিকার নাম
  const brandName =
    value("brandName", "আপনার সংবাদমাধ্যম");

  setText("pvBrand", brandName);
  setText("pvFooterBrand", brandName);

  // ওয়েবসাইট
  const site = value("site", "");

  setText(
    "pvSite",
    site || "NEWS · MEDIA"
  );

  // শিরোনাম
  setText(
    "pvHeadline",
    value("headline") ||
    "এখানে আপনার নিউজের আকর্ষণীয় শিরোনাম দেখা যাবে"
  );

  // ক্যাটাগরি
  setText(
    "pvCategory",
    value("category", "সর্বশেষ সংবাদ")
  );

  // তারিখ
  setText(
    "pvDate",
    value("date", "০৩ ডিসেম্বর ২০২৬")
  );

  if ($("pvDate")) {
    $("pvDate").style.display =
      checked("showDate") ? "" : "none";
  }

  // সংক্ষিপ্ত বিবরণ
  const summary = value("summary");

  setText(
    "pvSummary",
    summary || "সংক্ষিপ্ত বিবরণ এখানে দেখা যাবে।"
  );

  if ($("pvSummary")) {
    $("pvSummary").style.display =
      checked("showSummary") && !!summary ? "" : "none";
  }

  // ফুটার
  setText(
    "pvFooter",
    value("footer", "সত্যের সন্ধানে, মানুষের পাশে")
  );

  // ডিজাইন সেটিংস
  card.dataset.template = S.template;
  card.dataset.size = S.size;
  card.dataset.fit = S.fit;

  card.className = "card " + S.template;

  // ফন্ট সাইজ
  if ($("pvHeadline")) {
    $("pvHeadline").style.fontSize =
      value("font", "58") + "px";
  }

  // কালার
  const primary = value("primary", "#d71920");
  const secondary = value("secondary", "#087a43");

  card.style.setProperty("--primary", primary);
  card.style.setProperty("--secondary", secondary);

  // Slider-এর মান
  setText("zoomVal", value("zoom", "100") + "%");
  setText("posVal", value("pos", "50") + "%");
  setText("fontVal", value("font", "58") + "px");
}

// ==========================================
// PHOTO UPLOAD
// ==========================================

async function handlePhotoUpload(file) {
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("অনুগ্রহ করে একটি ছবি নির্বাচন করুন।");
    return;
  }

  try {
    S.photo = await readFile(file);
    update();
    setStatus("ছবি যুক্ত হয়েছে");
  } catch (error) {
    alert("ছবি আপলোড করা যায়নি।");
  }
}

// ==========================================
// LOGO UPLOAD
// ==========================================

async function handleLogoUpload(file) {
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("অনুগ্রহ করে একটি লোগো ছবি নির্বাচন করুন।");
    return;
  }

  try {
    S.logo = await readFile(file);
    update();
    setStatus("লোগো যুক্ত হয়েছে");
  } catch (error) {
    alert("লোগো আপলোড করা যায়নি।");
  }
}

// ==========================================
// REMOTE IMAGE URL
// ==========================================

async function loadRemoteImage(sourceURL) {
  const endpoint = getWorker();

  if (!endpoint) {
    throw new Error("Worker URL পাওয়া যায়নি");
  }

  const proxyURL =
    endpoint +
    "/image?url=" +
    encodeURIComponent(sourceURL);

  const response = await fetch(proxyURL);

  if (!response.ok) {
    let message = "ছবি পাওয়া যায়নি";

    try {
      const data = await response.json();
      message = data.error || message;
    } catch {}

    throw new Error(message);
  }

  const blob = await response.blob();

  if (!blob.type.startsWith("image/")) {
    throw new Error("সঠিক ছবির ফাইল পাওয়া যায়নি");
  }

  if (blob.size > 8 * 1024 * 1024) {
    throw new Error("ছবির আকার ৮ MB-এর বেশি");
  }

  return await readFile(blob);
}

// ==========================================
// NEWS IMPORT
// ==========================================

async function importNews() {
  const newsURL = value("url").trim();

  if (!newsURL) {
    alert("নিউজ লিংক দিন");
    return;
  }

  let parsedURL;

  try {
    parsedURL = new URL(newsURL);

    if (parsedURL.protocol !== "https:") {
      throw new Error("HTTPS URL ব্যবহার করুন");
    }
  } catch {
    alert("সঠিক পাবলিক HTTPS নিউজ URL দিন।");
    return;
  }

  const endpoint = getWorker();

  if (!endpoint) return;

  try {
    setStatus("নিউজ সংগ্রহ হচ্ছে...");

    const response = await fetch(
      endpoint + "/?url=" + encodeURIComponent(newsURL)
    );

    const data = await response.json();

    if (!response.ok || data.error) {
      throw new Error(
        data.error || "নিউজের তথ্য পাওয়া যায়নি"
      );
    }

    // শিরোনাম
    if (data.title) {
      setValue("headline", data.title);
    }

    // ছবি
    if (data.image) {
      try {
        S.photo = await loadRemoteImage(data.image);

        if ($("photoUrl")) {
          $("photoUrl").value = "";
        }
      } catch (imageError) {
        update();

        alert(
          "শিরোনাম পাওয়া গেছে, কিন্তু ছবি আনা যায়নি। " +
          "নিজের ডিভাইস থেকে ছবি আপলোড করতে পারো।"
        );

        setStatus("শিরোনাম পাওয়া গেছে");
        return;
      }
    }

    update();

    setStatus("নিউজ পাওয়া গেছে");

    alert("নিউজের শিরোনাম ও তথ্য পাওয়া গেছে।");

  } catch (error) {
    console.error("Import error:", error);

    setStatus("তথ্য পাওয়া যায়নি");

    alert("নিউজ আনা যায়নি: " + error.message);
  }
}

// ==========================================
// PNG EXPORT - FIXED PORTRAIT VERSION
// Exact output: 1080 × 1350 pixels
// Mobile zoom will not affect downloaded PNG
// ==========================================

async function exportCard() {
  if (!window.html2canvas || !card) {
    alert("ফটোকার্ড ডাউনলোড লাইব্রেরি পাওয়া যায়নি।");
    return;
  }

  const originalStyles = {
    zoom: card.style.getPropertyValue("zoom"),
    zoomPriority: card.style.getPropertyPriority("zoom"),
    transform: card.style.getPropertyValue("transform"),
    transformPriority: card.style.getPropertyPriority("transform"),
    width: card.style.getPropertyValue("width"),
    widthPriority: card.style.getPropertyPriority("width"),
    height: card.style.getPropertyValue("height"),
    heightPriority: card.style.getPropertyPriority("height")
  };

  try {
    setStatus("১০৮০ × ১৩৫০ PNG তৈরি হচ্ছে...");

    // ছবি লোড নিশ্চিত করা
    if (S.photo && img) {
      await waitForImage(img);
    }

    // লোগো লোড নিশ্চিত করা
    const logoImage = $("logoSlot")
      ? $("logoSlot").querySelector("img")
      : null;

    if (logoImage) {
      await waitForImage(logoImage);
    }

    // মোবাইল zoom সাময়িক বন্ধ
    card.style.setProperty("zoom", "1", "important");
    card.style.setProperty("transform", "none", "important");
    card.style.setProperty("width", "540px", "important");
    card.style.setProperty("height", "675px", "important");

    await new Promise(resolve => {
      requestAnimationFrame(() => {
        requestAnimationFrame(resolve);
      });
    });

    // মূল 540 × 675 কার্ড ক্যাপচার
    const canvas = await html2canvas(card, {
      scale: 2,
      width: 540,
      height: 675,

      // Desktop viewport ব্যবহার করে mobile media query এড়ানো
      windowWidth: 1200,
      windowHeight: 1500,

      backgroundColor: null,
      useCORS: true,
      allowTaint: false,
      imageTimeout: 30000,
      logging: false,

      onclone: function (doc) {
        const clonedCard = doc.getElementById("card");

        if (clonedCard) {
          clonedCard.style.setProperty("zoom", "1", "important");
          clonedCard.style.setProperty("transform", "none", "important");
          clonedCard.style.setProperty("width", "540px", "important");
          clonedCard.style.setProperty("height", "675px", "important");
          clonedCard.style.setProperty("min-width", "540px", "important");
          clonedCard.style.setProperty("max-width", "540px", "important");
          clonedCard.style.setProperty("min-height", "675px", "important");
          clonedCard.style.setProperty("max-height", "675px", "important");
        }
      }
    });

    // নিশ্চিত করা যে ক্যাপচার সঠিক হয়েছে
    if (canvas.width !== 1080 || canvas.height !== 1350) {
      throw new Error(
        "ভুল PNG মাপ পাওয়া গেছে: " +
        canvas.width + " × " + canvas.height
      );
    }

    // PNG ডাউনলোড
    canvas.toBlob(blob => {
      if (!blob) {
        setStatus("ডাউনলোড সমস্যা");
        alert("PNG তৈরি করা যায়নি।");
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "news-card-1080x1350.png";

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 2000);

      setStatus("১০৮০ × ১৩৫০ PNG ডাউনলোড সম্পন্ন");

    }, "image/png");

  } catch (error) {
    console.error("Export error:", error);

    setStatus("ডাউনলোড সমস্যা");
    alert("ডাউনলোড করা যায়নি: " + error.message);

  } finally {
    // আগের মোবাইল প্রিভিউ ফিরিয়ে আনা
    function restore(property, oldValue, priority) {
      if (oldValue) {
        card.style.setProperty(property, oldValue, priority);
      } else {
        card.style.removeProperty(property);
      }
    }

    restore("zoom", originalStyles.zoom, originalStyles.zoomPriority);
    restore("transform", originalStyles.transform, originalStyles.transformPriority);
    restore("width", originalStyles.width, originalStyles.widthPriority);
    restore("height", originalStyles.height, originalStyles.heightPriority);
  }
}


// ==========================================
// BRAND MANAGER
// ==========================================

function loadBrands() {
  try {
    const saved = localStorage.getItem(BRAND_STORAGE);

    S.brands = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(S.brands)) {
      S.brands = [];
    }
  } catch {
    S.brands = [];
  }

  renderBrands();
}

function saveBrands() {
  try {
    localStorage.setItem(
      BRAND_STORAGE,
      JSON.stringify(S.brands)
    );
  } catch {
    alert("ব্র্যান্ড সংরক্ষণ করা যায়নি।");
  }
}

function renderBrands() {
  const list = $("brandList");

  if (!list) return;

  list.replaceChildren();

  if (!S.brands.length) {
    const message = document.createElement("p");

    message.className = "hint";
    message.textContent = "এখনো কোনো ব্র্যান্ড সংরক্ষণ করা হয়নি।";

    list.appendChild(message);
    return;
  }

  S.brands.forEach((brand, index) => {
    const item = document.createElement("div");

    item.className = "brand-item";

    const name = document.createElement("b");
    name.textContent = brand.name || "নামহীন ব্র্যান্ড";

    const apply = document.createElement("button");
    apply.type = "button";
    apply.className = "btn muted";
    apply.textContent = "ব্যবহার করুন";
    apply.dataset.applyBrand = index;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "btn muted";
    remove.textContent = "মুছুন";
    remove.dataset.removeBrand = index;

    item.append(name, apply, remove);
    list.appendChild(item);
  });
}

function saveCurrentBrand() {
  const name = value("brandSave").trim() ||
    value("brandName").trim();

  if (!name) {
    alert("পত্রিকার নাম লিখুন।");
    return;
  }

  const brand = {
    name,
    logo: S.logo,
    site: value("site"),
    footer: value("footer"),
    primary: value("primary", "#d71920"),
    secondary: value("secondary", "#087a43")
  };

  S.brands.push(brand);

  saveBrands();
  renderBrands();

  setValue("brandSave", "");

  alert("ব্র্যান্ড সফলভাবে সংরক্ষণ হয়েছে।");
}

function applyBrand(index) {
  const brand = S.brands[index];

  if (!brand) return;

  setValue("brandName", brand.name);
  setValue("site", brand.site);
  setValue("footer", brand.footer);

  setValue("primary", brand.primary);
  setValue("secondary", brand.secondary);

  S.logo = brand.logo || null;

  update();

  setStatus("ব্র্যান্ড প্রয়োগ হয়েছে");
}

function deleteBrand(index) {
  if (!S.brands[index]) return;

  if (!confirm("এই ব্র্যান্ডটি মুছে ফেলতে চান?")) {
    return;
  }

  S.brands.splice(index, 1);

  saveBrands();
  renderBrands();
}

// ==========================================
// TAB NAVIGATION
// ==========================================

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.remove("active");
    });

    document.querySelectorAll(".pane").forEach(pane => {
      pane.classList.remove("active");
    });

    button.classList.add("active");

    const pane = $(button.dataset.tab);

    if (pane) {
      pane.classList.add("active");
    }
  });
});

// ==========================================
// TEMPLATE SELECT
// ==========================================

document.querySelectorAll("[data-template]").forEach(button => {
  button.addEventListener("click", () => {
    S.template = button.dataset.template;

    document.querySelectorAll("[data-template]").forEach(item => {
      item.classList.remove("selected");
    });

    button.classList.add("selected");

    update();
  });
});

// ==========================================
// SIZE SELECT
// ==========================================

document.querySelectorAll("[data-size]").forEach(button => {
  button.addEventListener("click", () => {
    S.size = button.dataset.size;

    document.querySelectorAll("[data-size]").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    update();
  });
});

// ==========================================
// IMAGE FIT SELECT
// ==========================================

document.querySelectorAll("[data-fit]").forEach(button => {
  button.addEventListener("click", () => {
    S.fit = button.dataset.fit;

    document.querySelectorAll("[data-fit]").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    update();
  });
});

// ==========================================
// FILE INPUTS
// ==========================================

if ($("photo")) {
  $("photo").addEventListener("change", event => {
    handlePhotoUpload(event.target.files[0]);
  });
}

if ($("logo")) {
  $("logo").addEventListener("change", event => {
    handleLogoUpload(event.target.files[0]);
  });
}

// ==========================================
// MANUAL IMAGE URL
// ==========================================

if ($("photoUrl")) {
  $("photoUrl").addEventListener("change", async event => {
    const url = event.target.value.trim();

    if (!url) return;

    try {
      const parsed = new URL(url);

      if (parsed.protocol !== "https:") {
        throw new Error("HTTPS ছবির URL ব্যবহার করুন");
      }

      setStatus("ছবি সংগ্রহ হচ্ছে...");

      S.photo = await loadRemoteImage(url);

      update();

      setStatus("ছবি যুক্ত হয়েছে");

    } catch (error) {
      alert("ছবি আনা যায়নি: " + error.message);
      setStatus("ছবি পাওয়া যায়নি");
    }
  });
}

// ==========================================
// IMPORT BUTTON
// ==========================================

if ($("import")) {
  $("import").addEventListener("click", importNews);
}

// ==========================================
// DOWNLOAD BUTTONS
// ==========================================

if ($("download")) {
  $("download").addEventListener("click", exportCard);
}

if ($("downloadTop")) {
  $("downloadTop").addEventListener("click", exportCard);
}

// ==========================================
// BRAND SAVE BUTTON
// ==========================================

if ($("saveBrand")) {
  $("saveBrand").addEventListener("click", saveCurrentBrand);
}

// ==========================================
// BRAND LIST BUTTONS
// ==========================================

if ($("brandList")) {
  $("brandList").addEventListener("click", event => {
    const applyButton = event.target.closest("[data-apply-brand]");
    const removeButton = event.target.closest("[data-remove-brand]");

    if (applyButton) {
      applyBrand(Number(applyButton.dataset.applyBrand));
    }

    if (removeButton) {
      deleteBrand(Number(removeButton.dataset.removeBrand));
    }
  });
}

// ==========================================
// INPUT UPDATE EVENTS
// ==========================================

[
  "headline",
  "category",
  "date",
  "summary",
  "brandName",
  "footer",
  "site",
  "zoom",
  "pos",
  "font",
  "primary",
  "secondary"
].forEach(id => {
  const element = $(id);

  if (element) {
    element.addEventListener("input", update);
    element.addEventListener("change", update);
  }
});

// ==========================================
// CHECKBOX EVENTS
// ==========================================

[
  "showDate",
  "showSummary",
  "showLogo"
].forEach(id => {
  const element = $(id);

  if (element) {
    element.addEventListener("change", update);
  }
});

// ==========================================
// RESET
// ==========================================

if ($("reset")) {
  $("reset").addEventListener("click", () => {
    if (!confirm("সব পরিবর্তন রিসেট করতে চান?")) {
      return;
    }

    S.template = "editorial";
    S.size = "portrait";
    S.fit = "cover";
    S.photo = null;
    S.logo = null;

    [
      "headline",
      "summary",
      "photoUrl",
      "url",
      "footer",
      "site",
      "brandSave"
    ].forEach(id => setValue(id, ""));

    setValue("category", "সর্বশেষ সংবাদ");
    setValue("date", "০৩ ডিসেম্বর ২০২৬");
    setValue("brandName", "আপনার সংবাদমাধ্যম");

    setValue("zoom", "100");
    setValue("pos", "50");
    setValue("font", "58");

    setValue("primary", "#d71920");
    setValue("secondary", "#087a43");

    if ($("photo")) $("photo").value = "";
    if ($("logo")) $("logo").value = "";

    if ($("showDate")) $("showDate").checked = true;
    if ($("showSummary")) $("showSummary").checked = true;
    if ($("showLogo")) $("showLogo").checked = true;

    document.querySelectorAll("[data-template]").forEach(button => {
      button.classList.toggle(
        "selected",
        button.dataset.template === "editorial"
      );
    });

    document.querySelectorAll("[data-size]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.size === "portrait"
      );
    });

    document.querySelectorAll("[data-fit]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.fit === "cover"
      );
    });

    update();
    setStatus("লোকাল এডিটর");
  });
}

// ==========================================
// INITIALIZE
// ==========================================

loadBrands();
update();

setStatus("লোকাল এডিটর");
