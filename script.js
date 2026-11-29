// Tap~N~Rate site settings — update this before publishing.
const SITE_EMAIL = "YOUR_EMAIL@example.com"; // Replace with your real enquiry email.

const cart = [];
const addTimers = new WeakMap();

const cartOpen = document.getElementById("cartOpen");
const cartClose = document.getElementById("cartClose");
const cartCount = document.getElementById("cartCount");
const drawerCount = document.getElementById("drawerCount");
const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");
const cartItems = document.getElementById("cartItems");
const cartEnquire = document.getElementById("cartEnquire");
const cartLive = document.getElementById("cartLive");
const formStatus = document.getElementById("formStatus");
const enquiryForm = document.getElementById("enquiryForm");
const emailLink = document.getElementById("emailLink");
const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".main-nav");
const backgroundRegions = document.querySelectorAll(".announcement, .site-header, main, .site-footer");

let lastFocusedElement = null;

document.getElementById("year").textContent = new Date().getFullYear();

function isConfiguredEmail() {
  const email = typeof SITE_EMAIL === "string" ? SITE_EMAIL.trim() : "";
  return Boolean(email) && email !== "YOUR_EMAIL@example.com";
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

function getCartTotal() {
  return cart.reduce((sum, item) => sum + item.qty, 0);
}

function announceCart(message) {
  cartLive.textContent = message;
}

function updateCart() {
  const total = getCartTotal();
  cartCount.textContent = total;
  drawerCount.textContent = `(${total})`;
  cartOpen.setAttribute("aria-label", `Open shopping bag, ${total} ${total === 1 ? "item" : "items"}`);
  cartEnquire.disabled = total === 0;

  if (!cart.length) {
    cartItems.innerHTML = '<p class="empty-cart">Your bag is currently empty.</p>';
    return;
  }

  cartItems.innerHTML = cart.map((item, index) => {
    const safeName = escapeHtml(item.name);
    return `
      <div class="cart-item">
        <div class="cart-item-info">
          <b>${safeName}</b>
          <small>Price confirmed by enquiry</small>
        </div>
        <div class="cart-item-actions">
          <button class="cart-qty-btn" type="button" data-dec="${index}" aria-label="Decrease quantity of ${safeName}">−</button>
          <span class="cart-qty" aria-label="Quantity ${item.qty}">${item.qty}</span>
          <button class="cart-qty-btn" type="button" data-inc="${index}" aria-label="Increase quantity of ${safeName}">+</button>
          <button class="cart-remove" type="button" data-remove="${index}" aria-label="Remove ${safeName} from bag">Remove</button>
        </div>
      </div>`;
  }).join("");
}

function setBackgroundInert(isInert) {
  backgroundRegions.forEach(region => {
    if ("inert" in region) {
      region.inert = isInert;
    }
  });
}

function getDrawerFocusable() {
  return [...cartDrawer.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')];
}

function openCart() {
  if (cartDrawer.classList.contains("open")) return;
  lastFocusedElement = document.activeElement;
  closeMobileNav();
  cartDrawer.classList.add("open");
  cartOverlay.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  cartOverlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("drawer-open");
  setBackgroundInert(true);
  cartClose.focus();
}

function closeCart() {
  if (!cartDrawer.classList.contains("open")) return;
  cartDrawer.classList.remove("open");
  cartOverlay.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  cartOverlay.setAttribute("aria-hidden", "true");
  document.body.classList.remove("drawer-open");
  setBackgroundInert(false);
  if (lastFocusedElement && lastFocusedElement.isConnected && typeof lastFocusedElement.focus === "function") {
    lastFocusedElement.focus();
  }
  lastFocusedElement = null;
}

function closeMobileNav() {
  if (!nav.classList.contains("open")) return;
  nav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}

function sendEnquiry(subject, body) {
  closeCart();
  if (!isConfiguredEmail()) {
    formStatus.textContent = "Before enquiries can be sent, replace YOUR_EMAIL@example.com in script.js with your business email.";
    document.getElementById("contact").scrollIntoView({ behavior: "smooth" });
    return false;
  }

  const recipient = SITE_EMAIL.trim();
  formStatus.textContent = "Opening your email app with your enquiry ready to send.";
  window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return true;
}

cartOpen.addEventListener("click", openCart);
cartClose.addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

document.querySelectorAll(".add-cart").forEach(button => {
  button.addEventListener("click", () => {
    const productName = button.dataset.product;
    const existing = cart.find(item => item.name === productName);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ name: productName, qty: 1 });
    }
    updateCart();
    announceCart(`Added ${productName} to bag. ${getCartTotal()} items in bag.`);

    const existingTimer = addTimers.get(button);
    if (existingTimer) clearTimeout(existingTimer);
    button.textContent = "Added ✓";
    addTimers.set(button, setTimeout(() => {
      button.textContent = "Add to cart";
      addTimers.delete(button);
    }, 1200));
  });
});

cartItems.addEventListener("click", event => {
  const inc = event.target.closest("[data-inc]");
  const dec = event.target.closest("[data-dec]");
  const remove = event.target.closest("[data-remove]");
  if (!inc && !dec && !remove) return;

  let index = -1;
  let action = "";
  if (inc) {
    index = Number(inc.dataset.inc);
    action = "inc";
    cart[index].qty += 1;
    announceCart(`Increased ${cart[index].name} quantity to ${cart[index].qty}.`);
  } else if (dec) {
    index = Number(dec.dataset.dec);
    action = "dec";
    const targetName = cart[index].name;
    cart[index].qty -= 1;
    if (cart[index].qty <= 0) {
      cart.splice(index, 1);
      announceCart(`Removed ${targetName} from bag.`);
    } else {
      announceCart(`Decreased ${targetName} quantity to ${cart[index].qty}.`);
    }
  } else if (remove) {
    index = Number(remove.dataset.remove);
    action = "remove";
    const targetName = cart[index].name;
    cart.splice(index, 1);
    announceCart(`Removed ${targetName} from bag.`);
  }

  updateCart();

  if (!cart.length) {
    cartClose.focus();
    return;
  }

  const nextIndex = Math.min(index, cart.length - 1);
  const nextControl = cartItems.querySelector(`[data-${action}="${nextIndex}"]`)
    || cartItems.querySelector(`[data-remove="${nextIndex}"]`);
  if (nextControl) nextControl.focus();
});

document.querySelectorAll(".buy-now").forEach(button => {
  button.addEventListener("click", () => {
    const product = button.dataset.product;
    sendEnquiry(
      `Enquiry: ${product}`,
      `Hello Tap~N~Rate,\n\nI am interested in: ${product}.\nPlease share the available options and pricing.\n\nThank you.`
    );
  });
});

cartEnquire.addEventListener("click", () => {
  if (!cart.length) return;
  const lines = cart.map(item => `- ${item.name}${item.qty > 1 ? ` (x${item.qty})` : ""}`).join("\n");
  sendEnquiry(
    "Enquiry about my Tap~N~Rate selection",
    `Hello Tap~N~Rate,\n\nI am interested in:\n${lines}\n\nPlease share the available options and pricing.\n\nThank you.`
  );
});

enquiryForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const name = String(data.get("name") || "").trim();
  const email = String(data.get("email") || "").trim();
  const interest = String(data.get("interest") || "").trim();
  const message = String(data.get("message") || "").trim();

  if (!name) {
    formStatus.textContent = "Please enter your name.";
    enquiryForm.elements.name.focus();
    return;
  }
  if (!email) {
    formStatus.textContent = "Please enter your business email.";
    enquiryForm.elements.email.focus();
    return;
  }
  if (!interest) {
    formStatus.textContent = "Please select a solution.";
    enquiryForm.elements.interest.focus();
    return;
  }

  const body = `Hello Tap~N~Rate,\n\nName: ${name}\nBusiness email: ${email}\nInterested in: ${interest}\nMessage: ${message || "Not provided"}\n\nThank you.`;
  sendEnquiry("New website enquiry", body);
});

menuToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});

nav.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", closeMobileNav);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (cartDrawer.classList.contains("open")) {
      closeCart();
      return;
    }
    if (nav.classList.contains("open")) {
      closeMobileNav();
      menuToggle.focus();
    }
    return;
  }

  if (event.key === "Tab" && cartDrawer.classList.contains("open")) {
    const focusable = getDrawerFocusable();
    if (!focusable.length) {
      event.preventDefault();
      cartDrawer.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !cartDrawer.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

const THEME_STORAGE_KEY = "tapnrate-theme";
const themeToggle = document.getElementById("themeToggle");
const themeMeta = document.getElementById("themeMeta");
const colorSchemeQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

function getStoredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage failures in restricted browsing modes.
  }
}

function applyTheme(theme, persist = false) {
  const activeTheme = theme === "dark" ? "dark" : "light";
  const isDark = activeTheme === "dark";
  const nextLabel = isDark ? "Switch to light mode" : "Switch to dark mode";

  document.documentElement.dataset.theme = activeTheme;
  if (themeMeta) {
    themeMeta.setAttribute("content", isDark ? "#0f0f0f" : "#111111");
  }
  if (themeToggle) {
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute("aria-label", nextLabel);
    themeToggle.setAttribute("title", nextLabel);
  }
  if (persist) {
    saveTheme(activeTheme);
  }
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    applyTheme(current === "dark" ? "light" : "dark", true);
  });
}

if (colorSchemeQuery) {
  colorSchemeQuery.addEventListener("change", event => {
    if (!getStoredTheme()) {
      applyTheme(event.matches ? "dark" : "light");
    }
  });
}

applyTheme(getStoredTheme() || (colorSchemeQuery && colorSchemeQuery.matches ? "dark" : "light"));

if (isConfiguredEmail()) {
  const configured = SITE_EMAIL.trim();
  emailLink.href = `mailto:${configured}`;
  emailLink.textContent = configured;
}

updateCart();
