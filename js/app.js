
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

function update() {
  if (!card || !img) return;

  // মূল ছবি দেখানো
  if (S.photo) {
    if (/^https?:\/\//i.test(S.photo)) {
      img.crossOrigin = "anonymous";
    } else {
      img.removeAttribute("crossorigin");
    }

    // একই ছবি বারবার রিলোড হওয়া বন্ধ
    if (img.getAttribute("src") !== S.photo) {
      img.src = S.photo;
    }

    img.style.display = "block";
    $("emptyPhoto").style.display = "none";
    img.style.objectFit = S.fit;
    img.style.objectPosition =
      "center " + $("pos").value + "%";
    img.style.transform =
      "scale(" + $("zoom").value / 100 + ")";
  } else {
    img.style.display = "none";
    $("emptyPhoto").style.display = "flex";
  }

  // লোগো
  const logo = $("pvLogo");

  if (logo) {
    if (S.logo) {
      if (logo.getAttribute("src") !== S.logo) {
        logo.src = S.logo;
      }
      logo.style.display = "block";
    } else {
      logo.style.display = "none";
    }
  }

  // শিরোনাম
  const headline = $("headline");
  const pvHeadline = $("pvHeadline");

  if (headline && pvHeadline) {
    pvHeadline.textContent = headline.value;
  }

  // অন্যান্য টেক্সট
  const subtitle = $("subtitle");
  const pvSubtitle = $("pvSubtitle");

  if (subtitle && pvSubtitle) {
    pvSubtitle.textContent = subtitle.value;
  }

  const location = $("location");
  const pvLocation = $("pvLocation");

  if (location && pvLocation) {
    pvLocation.textContent = location.value;
  }

  // তারিখ
  const date = $("date");
  const pvDate = $("pvDate");

  if (date && pvDate) {
    pvDate.textContent = date.value;
  }

  // টেমপ্লেট
  card.dataset.template = S.template;
  card.dataset.size = S.size;
}

// ফাইলকে Data URL-এ রূপান্তর
function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () =>
      reject(new Error("ফাইল পড়া যায়নি"));

    reader.readAsDataURL(file);
  });
}

// ছবি লোড হওয়ার জন্য অপেক্ষা
function waitForImage(image) {
  return new Promise((resolve, reject) => {
    if (image.complete && image.naturalWidth > 0) {
      resolve();
      return;
    }

    image.onload = () => resolve();
    image.onerror = () =>
      reject(new Error("ছবি লোড হয়নি"));
  });
}

// ছবি আপলোড
async function handlePhotoUpload(file) {
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("অনুগ্রহ করে একটি ছবি নির্বাচন করুন।");
    return;
  }

  try {
    S.photo = await readFile(file);
    update();
  } catch (error) {
    alert("ছবি আপলোড করা যায়নি।");
  }
}

// লোগো আপলোড
async function handleLogoUpload(file) {
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("অনুগ্রহ করে একটি ছবি নির্বাচন করুন।");
    return;
  }

  try {
    S.logo = await readFile(file);
    update();
  } catch (error) {
    alert("লোগো আপলোড করা যায়নি।");
  }
}

// নিউজ ফটোকার্ড ডাউনলোড
async function exportCard() {
  if (!window.html2canvas) {
    alert("ফটোকার্ড ডাউনলোড লাইব্রেরি পাওয়া যায়নি।");
    return;
  }

  try {
    // মূল ছবি লোড হয়েছে কি না পরীক্ষা
    if (S.photo) {
      await waitForImage(img);

      if (!img.naturalWidth) {
        throw new Error("মূল ছবি পাওয়া যায়নি");
      }
    }

    // লোগো লোড হওয়ার অপেক্ষা
    const logo = $("pvLogo");

    if (
      logo &&
      logo.style.display !== "none" &&
      logo.src
    ) {
      await waitForImage(logo);
    }

    // DOM আপডেট সম্পন্ন হওয়ার অপেক্ষা
    await new Promise(resolve =>
      requestAnimationFrame(() =>
        requestAnimationFrame(resolve)
      )
    );

    const canvas = await html2canvas(card, {
      scale: 2,
      backgroundColor: null,
      useCORS: true,
      allowTaint: false,
      imageTimeout: 30000,
      logging: false,
      width: 540,
      height: card.offsetHeight
    });

    const imageData = canvas.toDataURL("image/png");

    const link = document.createElement("a");
    link.download = "news-card-" + S.size + ".png";
    link.href = imageData;

    document.body.appendChild(link);
    link.click();
    link.remove();

  } catch (error) {
    console.error("Export error:", error);

    alert(
      "ফটোকার্ড ডাউনলোড করা যায়নি। " +
      "ছবিটি আবার আপলোড করে চেষ্টা করুন।"
    );
  }
}

// নিউজ লিংক থেকে তথ্য ও ছবি সংগ্রহ
async function importNews() {
  const newsURL = $("url").value.trim();

  if (!newsURL) {
    alert("নিউজ লিংক দিন");
    return;
  }

  let endpoint =
    localStorage.getItem("ncs_worker") ||
    prompt(
      "Cloudflare Worker URL দিন:",
      "https://news-card-importer.ameliaruby493.workers.dev"
    );

  if (!endpoint) return;

  endpoint = endpoint.replace(/\/+$/, "");

  localStorage.setItem("ncs_worker", endpoint);

  try {
    const response = await fetch(
      endpoint + "/?url=" + encodeURIComponent(newsURL)
    );

    const data = await response.json();

    if (!response.ok || data.error) {
      throw new Error(
        data.error || "নিউজের তথ্য পাওয়া যায়নি"
      );
    }

    // শিরোনাম বসানো
    $("headline").value = data.title || "";

    // মূল ছবি Worker থেকে এনে Data URL করা
    if (data.image) {
      const proxyURL =
        endpoint +
        "/image?url=" +
        encodeURIComponent(data.image);

      const imageResponse = await fetch(proxyURL);

      if (!imageResponse.ok) {
        throw new Error("Worker থেকে ছবি পাওয়া যায়নি");
      }

      const imageBlob = await imageResponse.blob();

      if (!imageBlob.type.startsWith("image/")) {
        throw new Error("সঠিক ছবির ফাইল পাওয়া যায়নি");
      }

      S.photo = await readFile(imageBlob);

      if ($("photoUrl")) {
        $("photoUrl").value = "";
      }
    } else {
      throw new Error("নিউজের মূল ছবি পাওয়া যায়নি");
    }

    update();

    // ছবি লোড নিশ্চিত করা
    await waitForImage(img);

    alert("নিউজের শিরোনাম ও মূল ছবি পাওয়া গেছে।");

  } catch (error) {
    console.error("Import error:", error);

    alert(
      "তথ্য বা ছবি আনা যায়নি: " + error.message
    );
  }
}

// ছবি আপলোড বাটন
if ($("photoFile")) {
  $("photoFile").addEventListener("change", event => {
    handlePhotoUpload(event.target.files[0]);
  });
}

// লোগো আপলোড বাটন
if ($("logoFile")) {
  $("logoFile").addEventListener("change", event => {
    handleLogoUpload(event.target.files[0]);
  });
}

// নিউজ ইমপোর্ট বাটন
if ($("import")) {
  $("import").addEventListener("click", importNews);
}

// ডাউনলোড বাটন
if ($("download")) {
  $("download").addEventListener("click", exportCard);
}

// ইনপুট পরিবর্তন হলে প্রিভিউ আপডেট
[
  "headline",
  "subtitle",
  "location",
  "date",
  "pos",
  "zoom"
].forEach(id => {
  const element = $(id);

  if (element) {
    element.addEventListener("input", update);
    element.addEventListener("change", update);
  }
});

// প্রাথমিক প্রিভিউ
update();
