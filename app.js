const photoPaths = [
  "assets/house-01.jpg",
  "assets/house-02.jpg",
  "assets/house-03.jpg",
  "assets/house-04.jpg",
  "assets/house-05.jpg",
  "assets/house-06.jpg",
];
const cardTints = ["#e7eee2", "#ece9df", "#e8e9ef", "#f0e7e1", "#efe7ec", "#e4ecee"];
const privateHostelNames = [
  "Marisusa",
  "Oakville",
  "Monte Crystal",
  "Azzana Lofts",
  "Queen Elizabeth Hostel",
  "State House Hostel",
  "Laquinta Hostel",
  "Ellok Hostel",
  "Kikoville Hostel",
];
const universityHostelGroups = [
  {
    location: "Rongo Town Unit",
    names: [
      "Shule-view Hostel",
      "Woodlands Hostel",
      "Valley-road Hostel",
      "High-rise Hostel",
      "Lower Highway Hostel",
      "Upper Highway Hostel",
      "Jennipher Hostel",
    ],
  },
  {
    location: "Lower Main Campus Unit",
    names: ["Pioneer Hostels - Phases I-VI", "Nyamarambe Hostels - Phases I-VII"],
  },
  {
    location: "Upper Main Campus Unit",
    names: [
      "Upper Nyayo Hostel",
      "Lower Nyayo Hostel",
      "Greenhouse Hostel",
      "Sugar-view Hostel",
      "White House Hostel",
    ],
  },
];

function createListing(name, category, location, imageIndex) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const universityListed = category === "university";
  return {
    id: `${category}-${slug}`,
    name,
    type: "unknown",
    label: universityListed ? "University-listed residence" : "User-provided · verify",
    location,
    distance: null,
    price: null,
    features: universityListed
      ? ["University residence", "Availability to confirm"]
      : ["Rent to confirm", "Room details to confirm"],
    image: photoPaths[imageIndex % photoPaths.length],
    tint: cardTints[imageIndex % cardTints.length],
  };
}

const privateListings = privateHostelNames.map((name, index) =>
  createListing(name, "private", "Rongo area · verify address", index),
);
const universityListings = universityHostelGroups.flatMap((group, groupIndex) =>
  group.names.map((name, index) =>
    createListing(name, "university", group.location, privateHostelNames.length + groupIndex + index),
  ),
);
const stays = [...privateListings, ...universityListings];

const listingGrid = document.querySelector("#listing-grid");
const emptyState = document.querySelector("#empty-state");
const allCount = document.querySelector("#all-count");
const searchForm = document.querySelector("#search-form");
const locationInput = document.querySelector("#location");
const budgetSelect = document.querySelector("#budget");
const sortSelect = document.querySelector("#sort-by");
const bookingDialog = document.querySelector("#booking-dialog");
const bookingForm = document.querySelector("#booking-form");
const toast = document.querySelector("#toast");

let activeFilter = "all";
let toastTimeout;

function getVisibleStays() {
  const query = locationInput.value.trim().toLowerCase();
  const maxPrice = budgetSelect.value === "any" ? Infinity : Number(budgetSelect.value);
  let visible = stays.filter((stay) => {
    const matchesType = activeFilter === "all" || stay.type === activeFilter;
    const matchesBudget = stay.price === null || stay.price <= maxPrice;
    const matchesQuery =
      !query ||
      ["rongo", "rongo university", "campus", "migori"].includes(query) ||
      `${stay.name} ${stay.location} ${stay.features.join(" ")}`.toLowerCase().includes(query);
    return matchesType && matchesBudget && matchesQuery;
  });

  if (sortSelect.value === "price-low") {
    visible = [...visible].sort((a, b) => {
      if (a.price === null) return b.price === null ? 0 : 1;
      if (b.price === null) return -1;
      return a.price - b.price;
    });
  } else if (sortSelect.value === "distance") {
    visible = [...visible].sort((a, b) => {
      if (a.distance === null) return b.distance === null ? 0 : 1;
      if (b.distance === null) return -1;
      return a.distance - b.distance;
    });
  }
  return visible;
}

function createStayCard(stay) {
  const card = document.createElement("article");
  card.className = "stay-card";
  card.innerHTML = `
    <div class="stay-photo listing-placeholder" style="--card-tint: ${stay.tint}">
      <span class="stay-badge">${stay.label}</span>
      <img class="stay-image" src="${stay.image}" alt="" loading="lazy" />
      <span class="photo-placeholder-label">Illustrative photo · not this property</span>
      <button class="save-button" type="button" aria-label="Save ${stay.name}" aria-pressed="false">♡</button>
    </div>
    <div class="stay-body">
      <div class="stay-title-row">
        <h3 class="stay-title">${stay.name}</h3>
      </div>
      <p class="stay-location"><span aria-hidden="true">⌖</span>${stay.location} · distance to campus to confirm</p>
      <div class="stay-features">${stay.features.map((feature) => `<span>${feature}</span>`).join("")}</div>
      <div class="stay-footer">
        <div class="stay-price"><strong>Rent to be confirmed</strong></div>
        <button class="view-button" type="button" data-book="${stay.id}">Enquire · demo</button>
      </div>
    </div>`;
  return card;
}

function renderStays() {
  const visibleStays = getVisibleStays();
  listingGrid.replaceChildren(...visibleStays.map(createStayCard));
  emptyState.hidden = visibleStays.length > 0;
  listingGrid.hidden = visibleStays.length === 0;
  allCount.textContent = String(visibleStays.length);
}

function showToast(message) {
  window.clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.classList.add("visible");
  toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 2300);
}

function openBooking(stayId) {
  const stay = stays.find((item) => item.id === stayId);
  if (!stay) return;

  document.querySelector("#booking-listing-id").value = stay.id;
  document.querySelector("#selected-stay").innerHTML =
    `<span><strong>${stay.name}</strong><small>${stay.location}</small></span><span><b>Price to confirm</b></span>`;
  document.querySelector("#booking-content").hidden = false;
  document.querySelector("#request-success").hidden = true;
  bookingForm.reset();
  const bookingDate = document.querySelector("#booking-date");
  setMinimumDate(bookingDate);
  bookingDate.value = moveInInput.value;
  bookingDialog.showModal();
}

function setMinimumDate(input) {
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  input.min = localToday;
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderStays();
  document.querySelector("#stays").scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelector(".filter-chip.selected")?.classList.remove("selected");
    button.classList.add("selected");
    renderStays();
  });
});

budgetSelect.addEventListener("change", renderStays);
sortSelect.addEventListener("change", renderStays);

locationInput.addEventListener("input", () => {
  if (!locationInput.value.trim()) renderStays();
});

listingGrid.addEventListener("click", (event) => {
  const bookButton = event.target.closest("[data-book]");
  if (bookButton) {
    openBooking(bookButton.dataset.book);
    return;
  }

  const saveButton = event.target.closest(".save-button");
  if (saveButton) {
    const saved = saveButton.getAttribute("aria-pressed") !== "true";
    saveButton.setAttribute("aria-pressed", String(saved));
    saveButton.classList.toggle("saved", saved);
    saveButton.textContent = saved ? "♥" : "♡";
    showToast(saved ? "Saved to your favourites on this device" : "Removed from your favourites");
  }
});

document.querySelector("#clear-filters").addEventListener("click", () => {
  locationInput.value = "";
  budgetSelect.value = "any";
  sortSelect.value = "recommended";
  activeFilter = "all";
  document.querySelector(".filter-chip.selected")?.classList.remove("selected");
  document.querySelector('[data-filter="all"]').classList.add("selected");
  renderStays();
});

bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!bookingForm.reportValidity()) return;

  const booking = {
    reference: `RS-${Date.now().toString(36).toUpperCase()}`,
    stayId: document.querySelector("#booking-listing-id").value,
    name: document.querySelector("#guest-name").value.trim(),
    phone: document.querySelector("#guest-phone").value.trim(),
    email: document.querySelector("#guest-email").value.trim(),
    moveIn: document.querySelector("#booking-date").value,
    createdAt: new Date().toISOString(),
  };

  try {
    const existing = JSON.parse(localStorage.getItem("rongostay-demo-requests") || "[]");
    localStorage.setItem("rongostay-demo-requests", JSON.stringify([...existing, booking]));
  } catch (error) {
    showToast("Could not save your demo request in this browser.");
    console.error("Could not save the demo booking request.", error);
    return;
  }

  document.querySelector("#booking-content").hidden = true;
  document.querySelector("#request-success").hidden = false;
  document.querySelector("#success-reference").innerHTML =
    `<strong>${booking.reference}</strong>Demo reference · saved only in this browser`;
});

document.querySelector("#dialog-close").addEventListener("click", () => bookingDialog.close());
document.querySelector("#done-button").addEventListener("click", () => bookingDialog.close());
bookingDialog.addEventListener("click", (event) => {
  if (event.target === bookingDialog) bookingDialog.close();
});

const moveInInput = document.querySelector("#check-in");
setMinimumDate(moveInInput);
moveInInput.addEventListener("change", () => {
  document.querySelector("#booking-date").value = moveInInput.value;
});
renderStays();
