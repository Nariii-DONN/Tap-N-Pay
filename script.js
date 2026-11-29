// Tap~N~Rate site settings — update SITE_EMAIL fallback & supabase-config.js before publishing.
const SITE_EMAIL = "YOUR_EMAIL@example.com"; // Fallback enquiry email when Supabase is not configured.
const CART_STORAGE_KEY = "tapnrate-cart";
const THEME_STORAGE_KEY = "tapnrate-theme";

const addTimers = new WeakMap();

const cartOpen = document.getElementById("cartOpen");
const cartCount = document.getElementById("cartCount");
const cartLive = document.getElementById("cartLive");
const productGrid = document.getElementById("productGrid");
const catalogStatus = document.getElementById("catalogStatus");
const bagItems = document.getElementById("bagItems");
const bagTotalCount = document.getElementById("bagTotalCount");
const bagEnquire = document.getElementById("bagEnquire");
const clearBagBtn = document.getElementById("clearBag");
const enquiryForm = document.getElementById("enquiryForm");
const formStatus = document.getElementById("formStatus");
const selectedBagBox = document.getElementById("selectedBagBox");
const selectedBagList = document.getElementById("selectedBagList");
const emailLink = document.getElementById("emailLink");
const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".main-nav");
const themeToggle = document.getElementById("themeToggle");
const themeMeta = document.getElementById("themeMeta");
const yearEl = document.getElementById("year");
const colorSchemeQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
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

function isConfiguredEmail() {
  const email = typeof SITE_EMAIL === "string" ? SITE_EMAIL.trim() : "";
  return Boolean(email) && email !== "YOUR_EMAIL@example.com";
}

function getSupabaseConfig() {
  const cfg = window.TAPNRATE_CONFIG || {};
  const url = typeof cfg.supabaseUrl === "string" ? cfg.supabaseUrl.trim().replace(/\/+$/, "") : "";
  const anonKey = typeof cfg.supabaseAnonKey === "string" ? cfg.supabaseAnonKey.trim() : "";
  const valid =
    Boolean(url) &&
    /^https?:\/\//i.test(url) &&
    url !== "YOUR_SUPABASE_URL" &&
    Boolean(anonKey) &&
    anonKey !== "YOUR_SUPABASE_ANON_KEY";
  return valid ? { url, anonKey } : null;
}

function getSupabaseHeaders(anonKey, extra = {}) {
  const headers = { apikey: anonKey, ...extra };
  if (!anonKey.startsWith("sb_")) {
    headers.Authorization = `Bearer ${anonKey}`;
  }
  return headers;
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(item => item && typeof item.name === "string" && item.name.trim() && Number.isInteger(item.qty) && item.qty > 0)
      .map(item => ({ name: item.name.trim(), qty: item.qty }));
  } catch {
    return [];
  }
}

let cart = loadCart();

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

function getCartTotal() {
  return cart.reduce((sum, item) => sum + item.qty, 0);
}

function announceCart(message) {
  if (cartLive) {
    cartLive.textContent = message;
  }
}

function updateHeaderBadge() {
  const total = getCartTotal();
  if (cartCount) {
    cartCount.textContent = total;
  }
  if (cartOpen) {
    cartOpen.setAttribute("aria-label", `View shopping bag, ${total} ${total === 1 ? "item" : "items"}`);
  }
}

function renderBagPage() {
  const total = getCartTotal();
  if (bagTotalCount) {
    bagTotalCount.textContent = `${total} ${total === 1 ? "item" : "items"}`;
  }
  if (bagEnquire) {
    bagEnquire.disabled = total === 0;
  }
  if (clearBagBtn) {
    clearBagBtn.disabled = total === 0;
  }
  if (!bagItems) return;

  if (!cart.length) {
    bagItems.innerHTML = `
      <div class="empty-bag-box">
        <p>Your bag is currently empty.</p>
        <a class="button button-dark" href="products.html">Browse products <span aria-hidden="true">↗</span></a>
      </div>`;
    return;
  }

  bagItems.innerHTML = cart.map((item, index) => {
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

function syncCartUI() {
  updateHeaderBadge();
  renderBagPage();
  renderSelectedBagSummary();
}

function addToCart(productName) {
  const existing = cart.find(item => item.name === productName);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ name: productName, qty: 1 });
  }
  saveCart();
  syncCartUI();
  announceCart(`Added ${productName} to bag. ${getCartTotal()} items in bag.`);
}

// Product Visual Templates (used when hydrating dynamic catalog from Supabase)
function getProductVisualHtml(visualKey) {
  const visuals = {
    review: `
      <div class="product-visual" aria-hidden="true">
        <div class="visual-label">TAP TO REVIEW</div>
        <div class="mock-card">
          <div class="mock-brand">TAP~N~RATE</div>
          <div class="mock-nfc">)))</div>
          <div class="mock-foot"><b>Google Review</b><small>Tap or scan</small></div>
          <div class="mock-qr"></div>
        </div>
        <div class="visual-shadow"></div>
      </div>`,
    qr: `
      <div class="product-visual visual-qr" aria-hidden="true">
        <div class="qr-poster">
          <span>SCAN.</span>
          <strong>Share<br>your experience.</strong>
          <div class="qr-large"><i></i></div>
          <small>YOUR REVIEW STARTS HERE</small>
        </div>
      </div>`,
    custom: `
      <div class="product-visual visual-custom" aria-hidden="true">
        <div class="custom-card">
          <span>YOUR BRAND.</span>
          <b>ONE TAP<br>AWAY.</b>
          <div class="custom-chip">NFC</div>
        </div>
        <div class="custom-card back">
          <span>CONNECT<br>INSTANTLY</span>
          <div class="custom-lines"></div>
        </div>
      </div>`,
    digital: `
      <div class="product-visual visual-digital" aria-hidden="true">
        <div class="digital-phone">
          <div class="digital-avatar">YN</div>
          <b>Your Name</b>
          <small>Business Professional</small>
          <div class="digital-action">Save contact</div>
          <div class="digital-links"><span>in</span><span>◎</span><span>↗</span></div>
        </div>
      </div>`,
    bulk: `
      <div class="product-visual visual-bulk" aria-hidden="true">
        <div class="bulk-stack"><div></div><div></div><div></div><div></div></div>
        <div class="bulk-tag">BUILT FOR<br>YOUR TEAM</div>
      </div>`,
    solutions: `
      <div class="product-visual visual-solutions" aria-hidden="true">
        <div class="solution-orb">✳</div>
        <div class="solution-type">IDEAS INTO<br>EXPERIENCES.</div>
        <div class="solution-caption">CUSTOM DIGITAL SOLUTIONS</div>
      </div>`
  };
  return visuals[visualKey] || visuals.custom;
}

async function loadSupabaseProducts() {
  if (!productGrid) return;
  const supabase = getSupabaseConfig();
  if (!supabase) return;

  try {
    const response = await fetch(
      `${supabase.url}/rest/v1/products?is_active=eq.true&select=slug,kicker,name,description,visual_key,is_featured&order=sort_order.asc`,
      {
        headers: getSupabaseHeaders(supabase.anonKey)
      }
    );
    if (!response.ok) return;
    const rows = await response.json();
    if (!Array.isArray(rows) || !rows.length) return;

    productGrid.innerHTML = rows.map(row => {
      const safeName = escapeHtml(row.name || "");
      const safeKicker = escapeHtml(row.kicker || "");
      const safeDesc = escapeHtml(row.description || "");
      const featuredClass = row.is_featured ? " featured-product" : "";
      return `
        <article class="product-card${featuredClass}">
          ${getProductVisualHtml(row.visual_key)}
          <div class="product-info">
            <div class="product-kicker">${safeKicker}</div>
            <h2>${safeName}</h2>
            <p>${safeDesc}</p>
            <div class="product-actions">
              <button class="button button-dark add-cart" type="button" data-product="${safeName}">Add to cart</button>
              <button class="button button-outline buy-now" type="button" data-product="${safeName}">Buy now <span aria-hidden="true">↗</span></button>
            </div>
          </div>
        </article>`;
    }).join("");
  } catch {
    // Keep static fallback catalog if Supabase is unreachable.
  }
}

if (productGrid) {
  productGrid.addEventListener("click", event => {
    const addBtn = event.target.closest(".add-cart");
    if (addBtn) {
      const productName = addBtn.dataset.product;
      addToCart(productName);

      if (catalogStatus) {
        catalogStatus.innerHTML = `${escapeHtml(productName)} added to bag. <a href="bag.html">View bag ↗</a>`;
      }

      const existingTimer = addTimers.get(addBtn);
      if (existingTimer) clearTimeout(existingTimer);
      addBtn.textContent = "Added ✓";
      addTimers.set(addBtn, setTimeout(() => {
        addBtn.textContent = "Add to cart";
        addTimers.delete(addBtn);
      }, 1200));
      return;
    }

    const buyBtn = event.target.closest(".buy-now");
    if (buyBtn) {
      const productName = buyBtn.dataset.product;
      window.location.href = `contact.html?interest=${encodeURIComponent(productName)}`;
    }
  });

  loadSupabaseProducts();
}

// Bag Page Actions
if (bagItems) {
  bagItems.addEventListener("click", event => {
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

    saveCart();
    syncCartUI();

    if (cart.length) {
      const nextIndex = Math.min(index, cart.length - 1);
      const nextControl = bagItems.querySelector(`[data-${action}="${nextIndex}"]`)
        || bagItems.querySelector(`[data-remove="${nextIndex}"]`);
      if (nextControl) nextControl.focus();
    }
  });
}

if (clearBagBtn) {
  clearBagBtn.addEventListener("click", () => {
    if (!cart.length) return;
    cart = [];
    saveCart();
    syncCartUI();
    announceCart("Bag cleared.");
  });
}

if (bagEnquire) {
  bagEnquire.addEventListener("click", () => {
    if (!cart.length) return;
    window.location.href = "contact.html?from=bag";
  });
}

// Contact Page: Query Param Prefill, Bag Summary, & Supabase Submission
function renderSelectedBagSummary() {
  if (!selectedBagBox || !selectedBagList) return;
  if (!cart.length) {
    selectedBagBox.hidden = true;
    selectedBagList.innerHTML = "";
    return;
  }
  selectedBagBox.hidden = false;
  selectedBagList.innerHTML = cart
    .map(item => `<li>${escapeHtml(item.name)}${item.qty > 1 ? ` (×${item.qty})` : ""}</li>`)
    .join("");
}

function setFormStatus(message, type = "") {
  if (!formStatus) return;
  formStatus.textContent = message;
  formStatus.classList.remove("is-error", "is-success");
  if (type) {
    formStatus.classList.add(type === "error" ? "is-error" : "is-success");
  }
}

function prefillContactForm() {
  if (!enquiryForm) return;
  const params = new URLSearchParams(window.location.search);
  const interestParam = (params.get("interest") || "").trim();
  const fromBag = params.get("from") === "bag";
  const select = enquiryForm.elements.interest;

  if (interestParam && select) {
    const matched = [...select.options].find(opt => opt.value === interestParam || opt.textContent === interestParam);
    if (matched) {
      select.value = matched.value || matched.textContent;
    }
  } else if (fromBag && cart.length && select) {
    if (cart.length === 1) {
      const single = cart[0].name;
      const matched = [...select.options].find(opt => opt.value === single || opt.textContent === single);
      select.value = matched ? (matched.value || matched.textContent) : "Selected items from bag";
    } else {
      select.value = "Selected items from bag";
    }
  }
}

async function submitEnquiryToSupabase(payload) {
  const supabase = getSupabaseConfig();
  if (!supabase) return { handled: false };

  const response = await fetch(`${supabase.url}/rest/v1/enquiries`, {
    method: "POST",
    headers: getSupabaseHeaders(supabase.anonKey, {
      "Content-Type": "application/json",
      Prefer: "return=minimal"
    }),
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(text || `Request failed with status ${response.status}`);
  }
  return { handled: true };
}

if (enquiryForm) {
  prefillContactForm();

  const submitBtn = enquiryForm.querySelector('button[type="submit"]');
  const defaultBtnHtml = submitBtn ? submitBtn.innerHTML : "";

  enquiryForm.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const interest = String(data.get("interest") || "").trim();
    const message = String(data.get("message") || "").trim();

    if (!name) {
      setFormStatus("Please enter your name.", "error");
      enquiryForm.elements.name.focus();
      return;
    }
    if (!email || !email.includes("@")) {
      setFormStatus("Please enter a valid business email.", "error");
      enquiryForm.elements.email.focus();
      return;
    }
    if (!interest) {
      setFormStatus("Please select a solution.", "error");
      enquiryForm.elements.interest.focus();
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const attachedItems = cart.map(item => ({ name: item.name, qty: item.qty }));
    const supabase = getSupabaseConfig();

    if (supabase) {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending enquiry...";
      }
      setFormStatus("Submitting your enquiry...");

      try {
        await submitEnquiryToSupabase({
          customer_name: name,
          customer_email: email,
          interest,
          selected_items: attachedItems,
          message: message || null,
          source_page: params.get("from") === "bag" ? "bag" : "contact"
        });

        enquiryForm.reset();
        if (attachedItems.length) {
          cart = [];
          saveCart();
          syncCartUI();
        }
        setFormStatus("Thank you! Your enquiry has been saved and we will get back to you soon.", "success");
      } catch {
        const fallbackHint = isConfiguredEmail()
          ? ` You can also email us directly at ${SITE_EMAIL.trim()}.`
          : "";
        setFormStatus(`Could not send your enquiry right now. Please try again.${fallbackHint}`, "error");
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = defaultBtnHtml;
        }
      }
      return;
    }

    if (!isConfiguredEmail()) {
      setFormStatus(
        "Configure Supabase credentials in supabase-config.js (or replace YOUR_EMAIL@example.com in script.js) to send enquiries.",
        "error"
      );
      return;
    }

    const bagSection = attachedItems.length
      ? `\n\nSelected items:\n${attachedItems.map(i => `- ${i.name}${i.qty > 1 ? ` (x${i.qty})` : ""}`).join("\n")}`
      : "";
    const body = `Hello Tap~N~Rate,\n\nName: ${name}\nBusiness email: ${email}\nInterested in: ${interest}\nMessage: ${message || "Not provided"}${bagSection}\n\nThank you.`;
    setFormStatus("Opening your email app with your enquiry ready to send.", "success");
    window.location.href = `mailto:${SITE_EMAIL.trim()}?subject=${encodeURIComponent("New website enquiry")}&body=${encodeURIComponent(body)}`;
  });
}

// Mobile Navigation
function closeMobileNav() {
  if (!nav || !nav.classList.contains("open")) return;
  nav.classList.remove("open");
  if (menuToggle) {
    menuToggle.setAttribute("aria-expanded", "false");
  }
}

if (menuToggle && nav) {
  menuToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });

  nav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMobileNav);
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      closeMobileNav();
      menuToggle.focus();
    }
  });
}

// Theme Toggle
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

if (emailLink && isConfiguredEmail()) {
  const configured = SITE_EMAIL.trim();
  emailLink.href = `mailto:${configured}`;
  emailLink.textContent = configured;
}

window.addEventListener("storage", event => {
  if (event.key === CART_STORAGE_KEY) {
    cart = loadCart();
    syncCartUI();
  } else if (event.key === THEME_STORAGE_KEY && (event.newValue === "dark" || event.newValue === "light")) {
    applyTheme(event.newValue);
  }
});

// Home Page: Full-Sized Scroll-Driven Exploded NFC Card Animation
function initExplodedCard() {
  const section = document.getElementById("cardAnatomy");
  const sticky = document.getElementById("explodeSticky");
  const stage = document.getElementById("explodeStage");
  const stack = document.getElementById("explodeStack");
  const toggleBtn = document.getElementById("explodeToggle");
  const slider = document.getElementById("explodeSlider");
  const readout = document.getElementById("explodeReadout");
  const badge = document.getElementById("explodeBadge");
  const scrollHint = document.getElementById("explodeScrollHint");
  const activeLayerDesc = document.getElementById("activeLayerDesc");
  const layerButtons = document.querySelectorAll("[data-layer-btn]");

  if (!section || !sticky || !stage || !stack || !toggleBtn || !slider) return;

  const LAYER_DESCRIPTIONS = {
    "4": "04 / Top Branded Face — Matte print finish with your brand call-to-action and a scannable fallback QR code.",
    "3": "03 / Protective Laminate & RF Field — Sealed shield engineered for 13.56 MHz contactless reading without batteries.",
    "2": "02 / Copper NFC Coil & Microchip — Precision perimeter antenna wired to a pre-configured chip holding your link.",
    "1": "01 / Weighted Base Core — Rigid backing substrate built for daily counter, table, and pocket durability."
  };
  const DEFAULT_DESC = "Every Tap~N~Rate card pairs a tuned NFC antenna coil with a printed QR backup inside a sleek, durable profile.";

  const reducedMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const hoverQuery = window.matchMedia ? window.matchMedia("(hover: hover)") : null;
  let currentPct = 0;
  let manualOverride = false;
  let lockedLayer = "";
  let lastScrollY = window.scrollY || 0;
  let rafPending = false;

  function updateLayerUI(layerId) {
    const active = layerId ? String(layerId) : "";
    if (active) {
      stack.dataset.activeLayer = active;
    } else {
      delete stack.dataset.activeLayer;
    }
    layerButtons.forEach(btn => {
      btn.setAttribute("aria-pressed", String(btn.dataset.layerBtn === active));
    });
    if (activeLayerDesc) {
      activeLayerDesc.textContent = (active && LAYER_DESCRIPTIONS[active]) || DEFAULT_DESC;
    }
  }

  function getScrollActiveLayer(pct) {
    if (pct < 16 || pct >= 94) return "";
    if (pct < 36) return "4";
    if (pct < 56) return "3";
    if (pct < 76) return "2";
    return "1";
  }

  function setExplodeProgress(rawPct, smooth = false) {
    const pct = Math.max(0, Math.min(100, Math.round(Number(rawPct) || 0)));
    currentPct = pct;
    sticky.classList.toggle("is-smooth", smooth);
    sticky.style.setProperty("--explode", (pct / 100).toFixed(3));
    slider.value = String(pct);
    if (readout) {
      readout.textContent = `${pct}%`;
    }
    const isExploded = pct >= 50;
    toggleBtn.setAttribute("aria-pressed", String(isExploded));
    toggleBtn.textContent = isExploded ? "Assemble card" : "Explode layers";
    if (badge) {
      badge.textContent =
        pct === 0 ? "SCROLL TO EXPLODE · 0%" :
        pct === 100 ? "EXPLODED VIEW · 100%" :
        `SEPARATING · ${pct}%`;
    }
    if (scrollHint) {
      scrollHint.style.opacity = pct > 12 ? "0" : "1";
    }
    if (!lockedLayer && !manualOverride) {
      updateLayerUI(getScrollActiveLayer(pct));
    }
  }

  function computeScrollProgress() {
    const rect = section.getBoundingClientRect();
    const header = document.querySelector(".site-header");
    const headerH = header ? header.offsetHeight : 82;
    const travel = Math.max(1, section.offsetHeight - sticky.offsetHeight);
    const raw = (headerH - rect.top) / travel;
    const normalized = Math.max(0, Math.min(1, (raw - 0.05) / 0.82));
    return Math.round(normalized * 100);
  }

  function syncWithScroll() {
    rafPending = false;
    if (manualOverride) return;
    setExplodeProgress(computeScrollProgress(), false);
  }

  function onScroll() {
    const currentY = window.scrollY || 0;
    if (manualOverride && Math.abs(currentY - lastScrollY) > 8) {
      manualOverride = false;
      lockedLayer = "";
    }
    lastScrollY = currentY;
    if (!rafPending) {
      rafPending = true;
      window.requestAnimationFrame(syncWithScroll);
    }
  }

  toggleBtn.addEventListener("click", () => {
    manualOverride = true;
    lockedLayer = "";
    const target = currentPct >= 50 ? 0 : 100;
    setExplodeProgress(target, true);
    updateLayerUI("");
  });

  slider.addEventListener("input", () => {
    manualOverride = true;
    setExplodeProgress(slider.value, false);
    if (!lockedLayer) {
      updateLayerUI(getScrollActiveLayer(currentPct));
    }
  });

  layerButtons.forEach(btn => {
    const id = btn.dataset.layerBtn;
    btn.addEventListener("click", () => {
      manualOverride = true;
      if (currentPct < 45) {
        setExplodeProgress(100, true);
      }
      lockedLayer = lockedLayer === id ? "" : id;
      updateLayerUI(lockedLayer);
    });
    btn.addEventListener("mouseenter", () => {
      if (!lockedLayer && currentPct >= 30) updateLayerUI(id);
    });
    btn.addEventListener("mouseleave", () => {
      if (!lockedLayer && !btn.matches(":focus")) {
        updateLayerUI(manualOverride ? "" : getScrollActiveLayer(currentPct));
      }
    });
  });

  if (hoverQuery && hoverQuery.matches && !(reducedMotionQuery && reducedMotionQuery.matches)) {
    stage.addEventListener("mousemove", event => {
      const rect = stage.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      sticky.style.setProperty("--tilt-x", `${(nx * 10).toFixed(2)}deg`);
      sticky.style.setProperty("--tilt-y", `${(-ny * 8).toFixed(2)}deg`);
    });
    stage.addEventListener("mouseleave", () => {
      sticky.style.setProperty("--tilt-x", "0deg");
      sticky.style.setProperty("--tilt-y", "0deg");
    });
  }

  if (reducedMotionQuery && reducedMotionQuery.matches) {
    manualOverride = true;
    setExplodeProgress(100, false);
    return;
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    if (!manualOverride && !rafPending) {
      rafPending = true;
      window.requestAnimationFrame(syncWithScroll);
    }
  }, { passive: true });

  setExplodeProgress(computeScrollProgress(), false);
}

initExplodedCard();
syncCartUI();
