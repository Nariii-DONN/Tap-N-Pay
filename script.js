// Tap~N~Rate site settings — update SITE_EMAIL fallback & firebase-config.js before publishing.
const SITE_EMAIL = "tapnpay.official@gmail.com"; // Fallback enquiry email when Firestore is unavailable.
const CART_STORAGE_KEY = "tapnrate-cart";
const ACTIVE_UID_STORAGE_KEY = "tapnrate-active-uid";
const AUTH_PERSIST_STORAGE_KEY = "tapnrate-auth-persist";
const PENDING_SIGNUP_STORAGE_KEY = "tapnrate-pending-signup";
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
const FIREBASE_SDK_VERSION = "13.4.0";
const formStatus = document.getElementById("formStatus");
const selectedBagBox = document.getElementById("selectedBagBox");
const selectedBagList = document.getElementById("selectedBagList");
const emailLink = document.getElementById("emailLink");
const authNavLink = document.getElementById("authNavLink");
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

function isValidEmail(value) {
  return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function hasUnsafeFormulaPrefix(value, allowPlusMinusAt = false) {
  if (typeof value !== "string" || !value) return false;
  return allowPlusMinusAt ? /^[=\t\r]/.test(value) : /^[=+\-@\t\r]/.test(value);
}

function getFirebaseConfig() {
  const cfg = window.TAPNRATE_FIREBASE_CONFIG || {};
  const apiKey = typeof cfg.apiKey === "string" ? cfg.apiKey.trim() : "";
  const authDomain = typeof cfg.authDomain === "string" ? cfg.authDomain.trim() : "";
  const projectId = typeof cfg.projectId === "string" ? cfg.projectId.trim() : "";
  const appId = typeof cfg.appId === "string" ? cfg.appId.trim() : "";
  const storageBucket = typeof cfg.storageBucket === "string" ? cfg.storageBucket.trim() : "";
  const messagingSenderId = typeof cfg.messagingSenderId === "string" ? cfg.messagingSenderId.trim() : "";
  const appCheckSiteKey = typeof cfg.appCheckSiteKey === "string" ? cfg.appCheckSiteKey.trim() : "";
  const rawProvider = typeof cfg.appCheckProvider === "string" ? cfg.appCheckProvider.trim().toLowerCase() : "";
  const appCheckProvider = rawProvider === "enterprise" ? "enterprise" : "v3";

  const isPlaceholder = val => !val || val.startsWith("YOUR_");
  if (isPlaceholder(apiKey) || isPlaceholder(authDomain) || isPlaceholder(projectId) || isPlaceholder(appId)) {
    return null;
  }
  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    appCheckProvider,
    appCheckSiteKey: isPlaceholder(appCheckSiteKey) ? "" : appCheckSiteKey
  };
}

const FIREBASE_SDK_INTEGRITY = {
  app: {
    url: `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-app-compat.js`,
    integrity: "sha384-vUeQRrZnYEGSJG28QTRheyEPzsOvJZ7eZtcwAXRYwqdXxbds3zzelpA5IkfJst4T"
  },
  auth: {
    url: `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-auth-compat.js`,
    integrity: "sha384-8vGoPNF0eSBQDVwYPTtpMBKGLPlwt3i4Fcm0S2n/yBS9Hm/K73f8BEbq5QVm8LGu"
  },
  firestore: {
    url: `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-firestore-compat.js`,
    integrity: "sha384-rX+cv4PoaSGY6KO8wZfVsz7XHAPPHA2DR1joMSeNnOyo+O9YN4Ed7x9W4A+9rZbM"
  },
  appCheck: {
    url: `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-app-check-compat.js`,
    integrity: "sha384-rSWrodA4qy0g4lYHekntuFaV3Vye9a6hjUM6+jHeElyknToogl6F41vZckuiIQxK"
  }
};

const loadedExternalScripts = new Map();

function loadScriptWithSRI(entry) {
  if (loadedExternalScripts.has(entry.url)) return loadedExternalScripts.get(entry.url);

  const promise = new Promise((resolve, reject) => {
    const existing = document.querySelector && document.querySelector(`script[src="${entry.url}"]`);
    if (existing) {
      if (existing.dataset && existing.dataset.loaded === "1") {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error(`Failed to load ${entry.url}`)), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = entry.url;
    script.integrity = entry.integrity;
    script.crossOrigin = "anonymous";
    script.async = true;
    script.addEventListener("load", () => {
      if (script.dataset) script.dataset.loaded = "1";
      resolve();
    });
    script.addEventListener("error", () => {
      loadedExternalScripts.delete(entry.url);
      if (script.parentNode) script.parentNode.removeChild(script);
      reject(Object.assign(new Error(`Failed to load ${entry.url}`), { code: "app/sdk-load-failed" }));
    });
    document.head.appendChild(script);
  });

  loadedExternalScripts.set(entry.url, promise);
  return promise;
}

let firebaseRuntimePromise = null;
let currentFirebaseUser = null;
let pendingSignupProfile = null;
let appCheckActivated = false;

function buildFirebaseRuntimeFromGlobal(fb, cfg) {
  const existingApps = fb.apps || [];
  const app = existingApps.length ? fb.app() : fb.initializeApp(cfg);
  let appCheck = null;

  if (cfg.appCheckSiteKey && typeof fb.appCheck === "function") {
    appCheck = fb.appCheck(app);
    if (!appCheckActivated) {
      try {
        const providerMode = String(cfg.appCheckProvider || "v3").trim().toLowerCase();
        const provider =
          providerMode === "enterprise" && typeof fb.appCheck.ReCaptchaEnterpriseProvider === "function"
            ? new fb.appCheck.ReCaptchaEnterpriseProvider(cfg.appCheckSiteKey)
            : (typeof fb.appCheck.ReCaptchaV3Provider === "function"
                ? new fb.appCheck.ReCaptchaV3Provider(cfg.appCheckSiteKey)
                : cfg.appCheckSiteKey);
        appCheck.activate(provider, true);
        buildFirebaseRuntimeFromGlobal.lastAppCheckError = null;
        appCheckActivated = true;
      } catch (err) {
        buildFirebaseRuntimeFromGlobal.lastAppCheckError = err || null;
        // Ignore App Check initialization warnings in unsupported/local environments.
      }
    }
  }

  const auth = fb.auth(app);
  const db = fb.firestore(app);

  const authMod = {
    GoogleAuthProvider: fb.auth.GoogleAuthProvider,
    setPersistence: (authInst, persistLocal) => {
      const p = fb.auth && fb.auth.Auth && fb.auth.Auth.Persistence;
      if (!p || typeof authInst.setPersistence !== "function") return Promise.resolve();
      return authInst.setPersistence(persistLocal ? p.LOCAL : p.SESSION);
    },
    onAuthStateChanged: (authInst, cb) => authInst.onAuthStateChanged(cb),
    signInWithEmailAndPassword: (authInst, email, password) => authInst.signInWithEmailAndPassword(email, password),
    createUserWithEmailAndPassword: (authInst, email, password) => authInst.createUserWithEmailAndPassword(email, password),
    sendPasswordResetEmail: (authInst, email) => authInst.sendPasswordResetEmail(email),
    signInWithPopup: (authInst, provider) => authInst.signInWithPopup(provider),
    signOut: authInst => authInst.signOut(),
    updateProfile: (user, data) => user.updateProfile(data),
    sendEmailVerification: user => user.sendEmailVerification(),
    reloadUser: async user => {
      if (typeof user.reload === "function") await user.reload();
      if (typeof user.getIdToken === "function") await user.getIdToken(true);
    }
  };

  const dbMod = {
    collection: (dbInst, path) => dbInst.collection(path),
    doc: (dbInst, col, id) => dbInst.collection(col).doc(id),
    where: (field, op, val) => ref => ref.where(field, op, val),
    limit: n => ref => ref.limit(n),
    query: (colRef, ...constraints) => constraints.reduce((q, fn) => fn(q), colRef),
    getDocs: q => q.get(),
    getDoc: async docRef => {
      const snap = await docRef.get();
      return {
        exists: () => Boolean(typeof snap.exists === "function" ? snap.exists() : snap.exists),
        data: () => snap.data()
      };
    },
    setDoc: (docRef, data) => docRef.set(data),
    updateDoc: (docRef, data) => docRef.update(data),
    addDoc: (colRef, data) => colRef.add(data),
    serverTimestamp: () => fb.firestore.FieldValue.serverTimestamp()
  };

  return { app, auth, db, appCheck, authMod, dbMod };
}

async function loadFirebaseRuntime() {
  const cfg = getFirebaseConfig();
  if (!cfg) return null;
  if (window.location && window.location.protocol === "file:") {
    throw Object.assign(new Error("HTTP origin required"), { code: "app/file-protocol" });
  }
  if (firebaseRuntimePromise) return firebaseRuntimePromise;

  firebaseRuntimePromise = (async () => {
    if (!window.firebase || !window.firebase.apps) {
      await loadScriptWithSRI(FIREBASE_SDK_INTEGRITY.app);
    }
    const parallelScripts = [];
    if (!window.firebase || typeof window.firebase.auth !== "function") {
      parallelScripts.push(loadScriptWithSRI(FIREBASE_SDK_INTEGRITY.auth));
    }
    if (!window.firebase || typeof window.firebase.firestore !== "function") {
      parallelScripts.push(loadScriptWithSRI(FIREBASE_SDK_INTEGRITY.firestore));
    }
    if (cfg.appCheckSiteKey && (!window.firebase || typeof window.firebase.appCheck !== "function")) {
      parallelScripts.push(loadScriptWithSRI(FIREBASE_SDK_INTEGRITY.appCheck));
    }
    await Promise.all(parallelScripts);
    if (!window.firebase) {
      throw new Error("Firebase runtime unavailable");
    }
    return buildFirebaseRuntimeFromGlobal(window.firebase, cfg);
  })().catch(error => {
    firebaseRuntimePromise = null;
    throw error;
  });

  return firebaseRuntimePromise;
}

function sanitizeCartItems(items) {
  if (!Array.isArray(items)) return [];
  const merged = new Map();
  for (const item of items) {
    if (!item || typeof item.name !== "string") continue;
    const name = item.name.trim().slice(0, 120);
    const qty = Number(item.qty);
    if (!name || !Number.isInteger(qty) || qty <= 0 || qty > 10000) continue;
    merged.set(name, (merged.get(name) || 0) + qty);
  }
  return [...merged.entries()].slice(0, 50).map(([name, qty]) => ({ name, qty }));
}

function mergeCartItems(baseItems, incomingItems) {
  return sanitizeCartItems([...sanitizeCartItems(baseItems), ...sanitizeCartItems(incomingItems)]);
}

function serializeBagJson(items) {
  const normalized = sanitizeCartItems(items);
  let json = JSON.stringify(normalized);
  while (json.length > 4096 && normalized.length > 0) {
    normalized.pop();
    json = JSON.stringify(normalized);
  }
  return json;
}

function parseRemoteBag(profile) {
  if (!profile || typeof profile !== "object") return { hasRemoteBag: false, items: [] };
  if (typeof profile.bagJson === "string") {
    try {
      return { hasRemoteBag: true, items: sanitizeCartItems(JSON.parse(profile.bagJson)) };
    } catch {
      return { hasRemoteBag: true, items: [] };
    }
  }
  if (Array.isArray(profile.bag)) {
    return { hasRemoteBag: false, items: sanitizeCartItems(profile.bag) };
  }
  return { hasRemoteBag: false, items: [] };
}

function isPersistentAuthMode() {
  try {
    return localStorage.getItem(AUTH_PERSIST_STORAGE_KEY) === "local";
  } catch {
    return false;
  }
}

function setActiveSessionUid(uid, remember = isPersistentAuthMode()) {
  try {
    if (!uid) {
      localStorage.removeItem(ACTIVE_UID_STORAGE_KEY);
      localStorage.removeItem(AUTH_PERSIST_STORAGE_KEY);
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.removeItem(ACTIVE_UID_STORAGE_KEY);
      }
      return;
    }
    if (remember) {
      localStorage.setItem(AUTH_PERSIST_STORAGE_KEY, "local");
      localStorage.setItem(ACTIVE_UID_STORAGE_KEY, uid);
      if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(ACTIVE_UID_STORAGE_KEY);
    } else {
      localStorage.setItem(AUTH_PERSIST_STORAGE_KEY, "session");
      localStorage.removeItem(ACTIVE_UID_STORAGE_KEY);
      if (typeof sessionStorage !== "undefined") sessionStorage.setItem(ACTIVE_UID_STORAGE_KEY, uid);
    }
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

function getActiveCartUid() {
  if (currentFirebaseUser && currentFirebaseUser.uid) return currentFirebaseUser.uid;
  try {
    if (typeof sessionStorage !== "undefined") {
      const sUid = (sessionStorage.getItem(ACTIVE_UID_STORAGE_KEY) || "").trim();
      if (sUid) return sUid;
    }
    return isPersistentAuthMode() ? (localStorage.getItem(ACTIVE_UID_STORAGE_KEY) || "").trim() : "";
  } catch {
    return "";
  }
}

function getCartStorageKey(uid = getActiveCartUid()) {
  return uid ? `${CART_STORAGE_KEY}:${uid}` : CART_STORAGE_KEY;
}

function loadCartByKey(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    return sanitizeCartItems(JSON.parse(raw));
  } catch {
    return [];
  }
}

function loadCart(uid = getActiveCartUid()) {
  return loadCartByKey(getCartStorageKey(uid));
}

function persistLocalCart(items, uid = getActiveCartUid()) {
  try {
    localStorage.setItem(getCartStorageKey(uid), serializeBagJson(items));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

let cart = loadCart();

function syncCartToFirestore(items) {
  if (!currentFirebaseUser || !currentFirebaseUser.uid || !currentFirebaseUser.emailVerified || !getFirebaseConfig()) {
    return;
  }
  const uid = currentFirebaseUser.uid;
  const bagJson = serializeBagJson(items);
  loadFirebaseRuntime()
    .then(runtime => {
      if (!runtime || !currentFirebaseUser || currentFirebaseUser.uid !== uid || !currentFirebaseUser.emailVerified) {
        return;
      }
      const { db, dbMod } = runtime;
      return dbMod.updateDoc(dbMod.doc(db, "users", uid), {
        bagJson,
        updatedAt: dbMod.serverTimestamp()
      });
    })
    .catch(() => {
      // Local storage remains the immediate fallback if offline.
    });
}

function saveCart() {
  persistLocalCart(cart);
  syncCartToFirestore(cart);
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

// Product Visual Templates (used when hydrating dynamic catalog from Firestore)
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

function renderProductCards(rows) {
  if (!productGrid || !Array.isArray(rows) || !rows.length) return false;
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
  return true;
}

async function loadProductsCatalog() {
  if (!productGrid || !getFirebaseConfig()) return;

  try {
    const runtime = await loadFirebaseRuntime();
    if (!runtime) return;
    const { db, dbMod } = runtime;
    const q = dbMod.query(dbMod.collection(db, "products"), dbMod.where("is_active", "==", true));
    const snap = await dbMod.getDocs(q);
    const rows = [];
    snap.forEach(docSnap => rows.push(docSnap.data()));
    rows.sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
    renderProductCards(rows);
  } catch {
    // Keep static fallback catalog if Firestore products are not seeded or unreachable.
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

  loadProductsCatalog();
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

// Contact Page: Query Param Prefill, Bag Summary, & Firestore Submission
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

function setStatusElement(targetEl, message, type = "") {
  if (!targetEl) return;
  targetEl.textContent = message;
  targetEl.classList.remove("is-error", "is-success");
  if (type) {
    targetEl.classList.add(type === "error" ? "is-error" : "is-success");
  }
}

function setFormStatus(message, type = "") {
  setStatusElement(formStatus, message, type);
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

async function submitEnquiryToFirestore(payload) {
  const runtime = await loadFirebaseRuntime();
  if (!runtime) return { handled: false };
  const { auth, db, dbMod } = runtime;
  const user = currentFirebaseUser || auth.currentUser;
  await dbMod.addDoc(dbMod.collection(db, "enquiries"), {
    ...payload,
    uid: user ? user.uid : null,
    status: "new",
    createdAt: dbMod.serverTimestamp()
  });
  return { handled: true };
}

if (enquiryForm) {
  prefillContactForm();

  const enquiryMountedAt = Date.now();
  const submitBtn = enquiryForm.querySelector('button[type="submit"]');
  const defaultBtnHtml = submitBtn ? submitBtn.innerHTML : "";

  enquiryForm.addEventListener("submit", async event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const honey = String(data.get("website") || "").trim();
    if (honey || Date.now() - enquiryMountedAt < 1500) {
      setFormStatus("Please take a moment before submitting your enquiry.", "error");
      return;
    }

    const name = String(data.get("name") || "").trim().slice(0, 120);
    const email = String(data.get("email") || "").trim().slice(0, 254);
    const interest = String(data.get("interest") || "").trim().slice(0, 120);
    const message = String(data.get("message") || "").trim().slice(0, 3000);

    if (!name) {
      setFormStatus("Please enter your name.", "error");
      enquiryForm.elements.name.focus();
      return;
    }
    if (hasUnsafeFormulaPrefix(name)) {
      setFormStatus("Name cannot start with =, +, -, or @.", "error");
      enquiryForm.elements.name.focus();
      return;
    }
    if (!isValidEmail(email)) {
      setFormStatus("Please enter a valid business email.", "error");
      enquiryForm.elements.email.focus();
      return;
    }
    if (!interest || hasUnsafeFormulaPrefix(interest)) {
      setFormStatus("Please select a valid solution.", "error");
      enquiryForm.elements.interest.focus();
      return;
    }
    if (message && hasUnsafeFormulaPrefix(message, true)) {
      setFormStatus("Message cannot start with an = formula prefix.", "error");
      enquiryForm.elements.message.focus();
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const attachedItems = cart.map(item => ({ name: item.name, qty: item.qty }));
    const payload = {
      customer_name: name,
      customer_email: email,
      interest,
      selected_items: attachedItems,
      message: message || null,
      source_page: params.get("from") === "bag" ? "bag" : "contact"
    };
    const hasFirebase = Boolean(getFirebaseConfig());

    if (hasFirebase) {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending enquiry...";
      }
      setFormStatus("Submitting your enquiry...");

      try {
        const result = await submitEnquiryToFirestore(payload);
        if (result.handled) {
          enquiryForm.reset();
          if (attachedItems.length) {
            cart = [];
            saveCart();
            syncCartUI();
          }
          setFormStatus("Thank you! Your enquiry has been saved and we will get back to you soon.", "success");
          return;
        }
      } catch {
        const fallbackHint = isConfiguredEmail()
          ? ` You can also email us directly at ${SITE_EMAIL.trim()}.`
          : "";
        setFormStatus(`Could not send your enquiry right now. Please try again.${fallbackHint}`, "error");
        return;
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = defaultBtnHtml;
        }
      }
    }

    if (!isConfiguredEmail()) {
      setFormStatus(
        "Configure Firebase credentials in firebase-config.js (or configure SITE_EMAIL in script.js) to send enquiries.",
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
  if (event.key === ACTIVE_UID_STORAGE_KEY || event.key === CART_STORAGE_KEY || event.key === getCartStorageKey()) {
    cart = loadCart();
    syncCartUI();
  } else if (event.key === THEME_STORAGE_KEY && (event.newValue === "dark" || event.newValue === "light")) {
    applyTheme(event.newValue);
  }
});

// Home Page: Smooth Scroll-Driven Exploded NFC Card + Full 360° 3D Mouse & Touch Orbit
function initExplodedCard() {
  const section = document.getElementById("cardAnatomy");
  const sticky = document.getElementById("explodeSticky");
  const stage = document.getElementById("explodeStage");
  const stack = document.getElementById("explodeStack");
  const orbitPad = document.getElementById("explodeOrbitPad");
  const resetBtn = document.getElementById("explodeReset");
  const badge = document.getElementById("explodeBadge");
  const scrollHint = document.getElementById("explodeScrollHint");
  const activeLayerDesc = document.getElementById("activeLayerDesc");

  if (!section || !sticky || !stage) return;

  const reducedMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const isReducedMotion = () => Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  const DEG2RAD = Math.PI / 180;

  function qNorm(q) {
    const len = Math.hypot(q[0], q[1], q[2], q[3]);
    return len > 1e-8 ? [q[0] / len, q[1] / len, q[2] / len, q[3] / len] : [0, 0, 0, 1];
  }

  function qMul(a, b) {
    return [
      a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
      a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
      a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
    ];
  }

  function qAxis(ax, ay, az, rad) {
    const half = rad * 0.5;
    const s = Math.sin(half);
    return [ax * s, ay * s, az * s, Math.cos(half)];
  }

  function qFromXY(yawRad, pitchRad) {
    return qMul(qAxis(0, 1, 0, yawRad), qAxis(1, 0, 0, pitchRad));
  }

  function qBasePose(eased) {
    const pitch = (50 + eased * 14) * DEG2RAD;
    const roll = (-18 - eased * 12) * DEG2RAD;
    return qNorm(qMul(qAxis(1, 0, 0, pitch), qAxis(0, 0, 1, roll)));
  }

  function qSlerp(a, b, t) {
    let bx = b[0];
    let by = b[1];
    let bz = b[2];
    let bw = b[3];
    let dot = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
    if (dot < 0) {
      dot = -dot;
      bx = -bx;
      by = -by;
      bz = -bz;
      bw = -bw;
    }
    if (dot > 0.9995) {
      return qNorm([
        a[0] + (bx - a[0]) * t,
        a[1] + (by - a[1]) * t,
        a[2] + (bz - a[2]) * t,
        a[3] + (bw - a[3]) * t
      ]);
    }
    const theta = Math.acos(dot);
    const sinTheta = Math.sin(theta);
    const wa = Math.sin((1 - t) * theta) / sinTheta;
    const wb = Math.sin(t * theta) / sinTheta;
    return [
      a[0] * wa + bx * wb,
      a[1] * wa + by * wb,
      a[2] * wa + bz * wb,
      a[3] * wa + bw * wb
    ];
  }

  function qAngle(a, b) {
    const dot = Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]));
    return 2 * Math.acos(dot);
  }

  function qToMatrix3d(q) {
    const [x, y, z, w] = qNorm(q);
    const xx = x * x;
    const yy = y * y;
    const zz = z * z;
    const xy = x * y;
    const xz = x * z;
    const yz = y * z;
    const xw = x * w;
    const yw = y * w;
    const zw = z * w;

    const m00 = 1 - 2 * (yy + zz);
    const m01 = 2 * (xy - zw);
    const m02 = 2 * (xz + yw);
    const m10 = 2 * (xy + zw);
    const m11 = 1 - 2 * (xx + zz);
    const m12 = 2 * (yz - xw);
    const m20 = 2 * (xz - yw);
    const m21 = 2 * (yz + xw);
    const m22 = 1 - 2 * (xx + yy);

    const f = n => n.toFixed(5);
    return `matrix3d(${f(m00)},${f(m10)},${f(m20)},0,${f(m01)},${f(m11)},${f(m21)},0,${f(m02)},${f(m12)},${f(m22)},0,0,0,0,1)`;
  }

  let targetProgress = 0;
  let currentProgress = 0;
  let targetHoverX = 0;
  let targetHoverY = 0;
  let currentHoverX = 0;
  let currentHoverY = 0;
  let hasUserOrbited = false;
  let isDragging = false;
  let activePointerId = null;
  let lastX = 0;
  let lastY = 0;
  let lastMoveTime = 0;
  let velYaw = 0;
  let velPitch = 0;
  let targetQ = qBasePose(0);
  let currentQ = targetQ;
  let rafId = 0;
  let lastFrameTime = 0;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function computeScrollTarget() {
    const rect = section.getBoundingClientRect();
    const header = document.querySelector(".site-header");
    const headerH = header ? header.offsetHeight : 82;
    const travel = Math.max(1, section.offsetHeight - sticky.offsetHeight);
    const raw = (headerH - rect.top) / travel;
    return Math.max(0, Math.min(1, raw / 0.84));
  }

  function getCaption(pct) {
    if (pct <= 4) return "Scroll down to reveal all four layers — or drag the card to rotate 360° in any direction.";
    if (pct < 96) return "All 4 layers separating — drag with mouse or touch to inspect from every angle.";
    return "All 4 layers exploded — 04 Top Face · 03 RF Seal · 02 Copper Coil & Chip · 01 Base Core.";
  }

  function syncOrbitUI() {
    if (resetBtn) {
      resetBtn.hidden = !hasUserOrbited;
    }
  }

  function getDisplayQ(quat, hoverX, hoverY) {
    if (Math.abs(hoverX) < 0.005 && Math.abs(hoverY) < 0.005) return quat;
    return qNorm(qMul(qFromXY(hoverX * DEG2RAD, hoverY * DEG2RAD), quat));
  }

  function render(progress, quat, hoverX, hoverY) {
    const eased = easeInOutCubic(Math.max(0, Math.min(1, progress)));
    const pct = Math.round(eased * 100);
    sticky.style.setProperty("--explode", eased.toFixed(4));

    if (stack) {
      stack.style.setProperty("--stack-transform", qToMatrix3d(getDisplayQ(quat, hoverX, hoverY)));
    }

    if (badge) {
      badge.textContent =
        pct <= 1 ? "SCROLL TO EXPLODE · 0%" :
        pct >= 99 ? "ALL 4 LAYERS · 100%" :
        `EXPLODING · ${pct}%`;
    }
    if (scrollHint) {
      scrollHint.style.opacity = pct > 10 ? "0" : "1";
    }
    if (activeLayerDesc) {
      activeLayerDesc.textContent = getCaption(pct);
    }
  }

  function tick(now) {
    const timestamp = typeof now === "number" ? now : 16.6667;
    const dtScale = lastFrameTime ? Math.max(0.5, Math.min(2.5, (timestamp - lastFrameTime) / 16.6667)) : 1;
    lastFrameTime = timestamp;

    const progLerp = 1 - Math.pow(1 - 0.12, dtScale);
    const hoverLerp = 1 - Math.pow(1 - 0.14, dtScale);
    const qLerp = 1 - Math.pow(1 - (isDragging ? 0.38 : 0.16), dtScale);

    currentProgress += (targetProgress - currentProgress) * progLerp;
    currentHoverX += (targetHoverX - currentHoverX) * hoverLerp;
    currentHoverY += (targetHoverY - currentHoverY) * hoverLerp;

    if (!hasUserOrbited) {
      const eased = easeInOutCubic(Math.max(0, Math.min(1, currentProgress)));
      targetQ = qBasePose(eased);
    } else if (!isDragging && (Math.abs(velYaw) > 0.0003 || Math.abs(velPitch) > 0.0003)) {
      targetQ = qNorm(qMul(qFromXY(velYaw * dtScale, velPitch * dtScale), targetQ));
      const decay = Math.pow(0.91, dtScale);
      velYaw *= decay;
      velPitch *= decay;
    } else if (!isDragging) {
      velYaw = 0;
      velPitch = 0;
    }

    currentQ = qSlerp(currentQ, targetQ, qLerp);

    const done =
      !isDragging &&
      Math.abs(targetProgress - currentProgress) < 0.0005 &&
      Math.abs(targetHoverX - currentHoverX) < 0.01 &&
      Math.abs(targetHoverY - currentHoverY) < 0.01 &&
      Math.abs(velYaw) <= 0.0003 &&
      Math.abs(velPitch) <= 0.0003 &&
      qAngle(currentQ, targetQ) < 0.0008;

    if (done) {
      currentProgress = targetProgress;
      currentHoverX = targetHoverX;
      currentHoverY = targetHoverY;
      currentQ = targetQ;
      render(currentProgress, currentQ, currentHoverX, currentHoverY);
      rafId = 0;
      lastFrameTime = 0;
      return;
    }

    render(currentProgress, currentQ, currentHoverX, currentHoverY);
    rafId = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    if (!rafId) {
      lastFrameTime = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function updateTargetsFromScroll() {
    targetProgress = computeScrollTarget();
    startLoop();
  }

  function absorbHoverAndEngageOrbit() {
    if (!hasUserOrbited) {
      currentQ = getDisplayQ(currentQ, currentHoverX, currentHoverY);
      targetQ = currentQ;
      currentHoverX = 0;
      currentHoverY = 0;
      targetHoverX = 0;
      targetHoverY = 0;
      hasUserOrbited = true;
      syncOrbitUI();
    }
  }

  function rotateByDelta(dYaw, dPitch) {
    absorbHoverAndEngageOrbit();
    targetQ = qNorm(qMul(qFromXY(dYaw, dPitch), targetQ));
    if (isReducedMotion()) {
      currentQ = targetQ;
      render(currentProgress, currentQ, 0, 0);
    } else {
      startLoop();
    }
  }

  function resetOrbit() {
    hasUserOrbited = false;
    isDragging = false;
    activePointerId = null;
    velYaw = 0;
    velPitch = 0;
    stage.classList.remove("is-dragging");
    syncOrbitUI();
    const eased = easeInOutCubic(Math.max(0, Math.min(1, currentProgress)));
    targetQ = qBasePose(eased);
    if (isReducedMotion()) {
      currentQ = targetQ;
      render(currentProgress, currentQ, 0, 0);
    } else {
      startLoop();
    }
  }

  function isTouchOrbitTarget(target) {
    if (!orbitPad) return true;
    return target === orbitPad || (typeof orbitPad.contains === "function" && orbitPad.contains(target));
  }

  stage.addEventListener("pointerdown", event => {
    const pointerType = event.pointerType || "mouse";
    if (pointerType === "mouse" && event.button !== 0) return;
    if (event.target && typeof event.target.closest === "function" && event.target.closest("button, a")) return;
    if (pointerType !== "mouse" && !isTouchOrbitTarget(event.target)) return;

    absorbHoverAndEngageOrbit();
    isDragging = true;
    activePointerId = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    lastMoveTime = Date.now();
    velYaw = 0;
    velPitch = 0;
    stage.classList.add("is-dragging");

    if (typeof stage.setPointerCapture === "function") {
      try {
        stage.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture errors for synthetic/detached events.
      }
    }
  });

  stage.addEventListener("pointermove", event => {
    const pointerType = event.pointerType || "mouse";

    if (isDragging && event.pointerId === activePointerId) {
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      lastMoveTime = Date.now();

      const sens = pointerType === "mouse" ? 0.0085 : 0.0115;
      const dYaw = dx * sens;
      const dPitch = -dy * sens;
      const maxVel = 0.22;

      velYaw = Math.max(-maxVel, Math.min(maxVel, velYaw * 0.45 + dYaw * 0.55));
      velPitch = Math.max(-maxVel, Math.min(maxVel, velPitch * 0.45 + dPitch * 0.55));
      rotateByDelta(dYaw, dPitch);
      return;
    }

    if (!isDragging && pointerType === "mouse" && !isReducedMotion()) {
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      targetHoverX = nx * 12;
      targetHoverY = -ny * 8;
      startLoop();
    }
  });

  function endDrag(event) {
    if (!isDragging || (event && event.pointerId !== undefined && event.pointerId !== activePointerId)) return;
    isDragging = false;
    stage.classList.remove("is-dragging");
    if (event && event.pointerId !== undefined && typeof stage.releasePointerCapture === "function") {
      try {
        stage.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore if capture already released.
      }
    }
    activePointerId = null;
    if (Date.now() - lastMoveTime > 90 || isReducedMotion()) {
      velYaw = 0;
      velPitch = 0;
    }
    if (!isReducedMotion()) {
      startLoop();
    }
  }

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  stage.addEventListener("pointerleave", event => {
    if (!isDragging && (!event.pointerType || event.pointerType === "mouse")) {
      targetHoverX = 0;
      targetHoverY = 0;
      if (!isReducedMotion()) startLoop();
    }
  });

  stage.addEventListener("dblclick", event => {
    if (event.target && typeof event.target.closest === "function" && event.target.closest("button, a")) return;
    if (hasUserOrbited) resetOrbit();
  });

  stage.addEventListener("keydown", event => {
    const step = 12 * DEG2RAD;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      rotateByDelta(-step, 0);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      rotateByDelta(step, 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      rotateByDelta(0, step);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      rotateByDelta(0, -step);
    } else if ((event.key === "r" || event.key === "R" || event.key === "0" || event.key === "Escape") && hasUserOrbited) {
      event.preventDefault();
      resetOrbit();
    }
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", resetOrbit);
  }

  if (isReducedMotion()) {
    currentProgress = 1;
    targetProgress = 1;
    targetQ = qBasePose(1);
    currentQ = targetQ;
    render(1, currentQ, 0, 0);
    return;
  }

  window.addEventListener("scroll", updateTargetsFromScroll, { passive: true });
  window.addEventListener("resize", updateTargetsFromScroll, { passive: true });
  targetProgress = computeScrollTarget();
  currentProgress = targetProgress;
  targetQ = qBasePose(easeInOutCubic(currentProgress));
  currentQ = targetQ;
  render(currentProgress, currentQ, 0, 0);
}

initExplodedCard();
syncCartUI();

// Firebase Authentication & Cloud Firestore Account Flow (login.html, signup.html & header sync)
function extractAppCheckHttpStatus(acErr) {
  if (!acErr) return null;
  const rawStatus = acErr.customData && acErr.customData.httpStatus;
  if (Number.isFinite(Number(rawStatus)) && Number(rawStatus) >= 400) {
    return Number(rawStatus);
  }
  const msg = typeof acErr.message === "string" ? acErr.message : "";
  const match = msg.match(/(?:previous\s+|^\s*)(\d{3})\s+error\b/i);
  return match ? Number(match[1]) : null;
}

function formatAppCheckDiagnostic(acErr, host) {
  const acCode = (acErr && typeof acErr.code === "string" && acErr.code) || "appCheck/error";
  const httpStatus = extractAppCheckHttpStatus(acErr);
  if (httpStatus === 403) {
    return `Firebase App Check rejected attestation${host} (${acCode}, HTTP 403). Confirm the reCAPTCHA Enterprise site key in firebase-config.js matches Firebase Console -> App Check, belongs to this GCP project, and allows this domain.`;
  }
  if (httpStatus === 400) {
    return `Firebase App Check rejected token exchange${host} (${acCode}, HTTP 400). Confirm your Web App ID is registered with the matching reCAPTCHA provider in Firebase Console -> App Check.`;
  }
  const statusDetail = httpStatus ? `, HTTP ${httpStatus}` : "";
  return `Authentication blocked by Firebase App Check${host} (${acCode}${statusDetail}). Verify your reCAPTCHA key and App Check provider settings.`;
}

function formatFirebaseAuthError(error, appCheckError = null) {
  const code = error && typeof error.code === "string" ? error.code : "";
  const host = window.location && window.location.hostname ? ` (${window.location.hostname})` : "";
  if (code.startsWith("auth/requests-from-referer")) {
    return `Requests from${host || " this domain"} are blocked by Google Cloud API key referrer restrictions.`;
  }
  if (code.startsWith("appCheck/")) {
    return formatAppCheckDiagnostic(error, host);
  }
  const map = {
    "app/file-protocol": "Firebase Authentication requires an http:// or https:// server (not a local file:// URL).",
    "app/sdk-load-failed": "Could not load Firebase scripts. Check your connection, ad blocker, or browser security settings.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/user-disabled": "This account has been disabled. Please contact support.",
    "auth/user-token-expired": "Your session expired. Please sign in again.",
    "auth/requires-recent-login": "Please sign in again to complete this action.",
    "auth/user-not-found": "Incorrect email or password.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/email-already-in-use": "An account with this email already exists. Try signing in instead.",
    "auth/account-exists-with-different-credential": "An account already exists with this email using a different sign-in method.",
    "auth/weak-password": "Password must be at least 6 characters long.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/popup-closed-by-user": "Google sign-in was closed before completion.",
    "auth/cancelled-popup-request": "Sign-in popup was cancelled. Please try again.",
    "auth/popup-blocked": "Popup was blocked by your browser. Please allow popups for this site and click Continue with Google again, or sign in with email.",
    "auth/operation-not-allowed": "This sign-in method is not enabled in Firebase Authentication.",
    "auth/unauthorized-domain": `This domain${host} is not added under Firebase Authentication Authorized Domains.`,
    "auth/firebase-app-check-token-is-invalid": `App Check token was rejected${host}. Make sure firebase-config.js matches your Firebase App Check provider (reCAPTCHA Enterprise/v3) and this domain is allowed.`,
    "auth/app-check-token-is-invalid": `App Check token was rejected${host}. Make sure firebase-config.js matches your Firebase App Check provider (reCAPTCHA Enterprise/v3) and this domain is allowed.`,
    "auth/api-key-not-valid": "Firebase API key is invalid or blocked for Identity Toolkit in Google Cloud Console.",
    "auth/api-key-not-valid.-please-pass-a-valid-api-key.": "Firebase API key is invalid or blocked for Identity Toolkit in Google Cloud Console.",
    "auth/internal-error": `Authentication error${host}. Check Firebase Authorized Domains, API key restrictions, and App Check.`,
    "auth/network-request-failed": "Network error connecting to Firebase. Please check your connection."
  };
  const normalizedCode = code.replace(/\.+$/, "");
  const acErr = appCheckError || buildFirebaseRuntimeFromGlobal.lastAppCheckError;
  if (
    acErr
    && (normalizedCode === "auth/internal-error"
      || normalizedCode === "auth/firebase-app-check-token-is-invalid"
      || normalizedCode === "auth/app-check-token-is-invalid")
  ) {
    return formatAppCheckDiagnostic(acErr, host);
  }
  if (map[code]) return map[code];
  if (map[normalizedCode]) return map[normalizedCode];
  return code
    ? `Could not complete authentication (${code}). Please verify your details and try again.`
    : "Could not complete authentication. Please verify your details and try again.";
}

async function resolveFirebaseAuthError(runtime, error) {
  const rawCode = error && typeof error.code === "string" ? error.code.replace(/\.+$/, "") : "";
  let acError = buildFirebaseRuntimeFromGlobal.lastAppCheckError || null;
  const appCheckRelated =
    rawCode === "auth/internal-error"
    || rawCode === "auth/firebase-app-check-token-is-invalid"
    || rawCode === "auth/app-check-token-is-invalid";
  if (appCheckRelated && runtime && runtime.appCheck && typeof runtime.appCheck.getToken === "function") {
    try {
      await runtime.appCheck.getToken(false);
      buildFirebaseRuntimeFromGlobal.lastAppCheckError = null;
      acError = null;
    } catch (err) {
      acError = err || null;
      buildFirebaseRuntimeFromGlobal.lastAppCheckError = acError;
    }
  }
  return formatFirebaseAuthError(error, acError);
}

function getSafeRedirectTarget() {
  const params = new URLSearchParams(window.location.search);
  const next = (params.get("next") || "").trim();
  const allowedPages = new Set([
    "index.html",
    "products.html",
    "how-it-works.html",
    "benefits.html",
    "about.html",
    "contact.html",
    "bag.html"
  ]);
  return allowedPages.has(next) ? next : "";
}

function updateHeaderAuthUI(user) {
  currentFirebaseUser = user || null;
  if (authNavLink) {
    if (user) {
      const display = (user.displayName || "").trim();
      const firstName = display ? display.split(/\s+/)[0] : "";
      authNavLink.textContent = firstName ? firstName.slice(0, 14) : "Account";
      authNavLink.href = "login.html";
      authNavLink.classList.add("is-signed-in");
      authNavLink.setAttribute("aria-label", `Signed in as ${user.email || "user"}, open account`);
    } else {
      const onSignup = Boolean(document.getElementById("signupForm"));
      authNavLink.textContent = onSignup ? "Sign up" : "Sign in";
      authNavLink.href = onSignup ? "signup.html" : "login.html";
      authNavLink.classList.remove("is-signed-in");
      authNavLink.removeAttribute("aria-label");
    }
  }

  if (user && enquiryForm) {
    if (enquiryForm.elements.name && !enquiryForm.elements.name.value.trim() && user.displayName) {
      enquiryForm.elements.name.value = user.displayName;
    }
    if (enquiryForm.elements.email && !enquiryForm.elements.email.value.trim() && user.email) {
      enquiryForm.elements.email.value = user.email;
    }
  }
}

async function initFirebaseAuthAndAccount() {
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  const authForm = loginForm || signupForm;
  const authAccountView = document.getElementById("authAccountView");
  const authStatus = document.getElementById("authStatus");
  const authConfigNotice = document.getElementById("authConfigNotice");
  const googleAuthBtn = document.getElementById("googleAuthBtn");
  const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");
  const accountGreeting = document.getElementById("accountGreeting");
  const accountEmail = document.getElementById("accountEmail");
  const accountBusiness = document.getElementById("accountBusiness");
  const accountVerifyRow = document.getElementById("accountVerifyRow");
  const accountVerifyText = document.getElementById("accountVerifyText");
  const verifyEmailBtn = document.getElementById("verifyEmailBtn");
  const verifyRefreshBtn = document.getElementById("verifyRefreshBtn");
  const rememberMeCheckbox = document.getElementById("rememberMe");
  const accountProfileForm = document.getElementById("accountProfileForm");
  let lastVerificationSentAt = 0;

  function readPendingSignupMeta() {
    try {
      if (typeof sessionStorage === "undefined") return null;
      const raw = sessionStorage.getItem(PENDING_SIGNUP_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function savePendingSignupMeta(meta) {
    try {
      if (typeof sessionStorage === "undefined") return;
      if (!meta) sessionStorage.removeItem(PENDING_SIGNUP_STORAGE_KEY);
      else sessionStorage.setItem(PENDING_SIGNUP_STORAGE_KEY, JSON.stringify(meta));
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
  }
  const accountStatus = document.getElementById("accountStatus");
  const accountEnquiryList = document.getElementById("accountEnquiryList");
  const signOutBtn = document.getElementById("signOutBtn");

  // Bind accessible Show/Hide password toggles regardless of Firebase config state.
  document.querySelectorAll(".password-toggle").forEach(btn => {
    btn.addEventListener("click", () => {
      const wrapper = btn.closest(".password-field");
      const input = wrapper ? wrapper.querySelector("input") : null;
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-pressed", String(show));
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
  });

  const hasConfig = Boolean(getFirebaseConfig());
  if (authConfigNotice) {
    authConfigNotice.hidden = hasConfig;
  }

  function setButtonBusy(btn, busy, busyLabel, defaultHtml) {
    if (!btn) return;
    btn.disabled = busy;
    if (busy) {
      btn.textContent = busyLabel;
    } else {
      btn.innerHTML = defaultHtml;
    }
  }

  async function ensureUserProfile(runtime, user, extra = {}, forceUpdate = false) {
    if (!user || !user.emailVerified) return null;
    const { db, dbMod } = runtime;
    const userRef = dbMod.doc(db, "users", user.uid);
    const snap = await dbMod.getDoc(userRef);

    const existing = snap.exists() ? snap.data() : null;
    const storedPending = readPendingSignupMeta();
    const signupExtra =
      (pendingSignupProfile && pendingSignupProfile.email === (user.email || "") && pendingSignupProfile) ||
      (storedPending && storedPending.email === (user.email || "") && storedPending) ||
      null;

    const rawFullName = String(
      extra.fullName !== undefined
        ? extra.fullName
        : (signupExtra && signupExtra.fullName) || (existing && existing.fullName) || user.displayName || ""
    ).trim().slice(0, 120);
    const fullName = hasUnsafeFormulaPrefix(rawFullName) ? "" : rawFullName;

    const rawBusiness = String(
      extra.businessName !== undefined
        ? extra.businessName
        : (signupExtra && signupExtra.businessName) || (existing && existing.businessName) || ""
    ).trim().slice(0, 120);
    const businessName = hasUnsafeFormulaPrefix(rawBusiness) ? "" : rawBusiness;

    if (!snap.exists()) {
      const docData = {
        uid: user.uid,
        fullName,
        businessName,
        email: user.email || "",
        provider: extra.provider || (signupExtra && signupExtra.provider) || "password",
        bagJson: serializeBagJson(cart),
        createdAt: dbMod.serverTimestamp(),
        updatedAt: dbMod.serverTimestamp()
      };
      await dbMod.setDoc(userRef, docData);
      savePendingSignupMeta(null);
      return docData;
    }

    if (forceUpdate) {
      await dbMod.updateDoc(userRef, {
        fullName,
        businessName,
        email: user.email || existing.email || "",
        updatedAt: dbMod.serverTimestamp()
      });
      savePendingSignupMeta(null);
      return { ...existing, fullName, businessName };
    }

    savePendingSignupMeta(null);
    return existing;
  }

  async function syncAccountBagOnAuth(runtime, user) {
    const guestItems = loadCartByKey(CART_STORAGE_KEY);
    const localAccountItems = loadCartByKey(getCartStorageKey(user.uid));

    setActiveSessionUid(user.uid, isPersistentAuthMode());
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }

    if (!user.emailVerified) {
      cart = guestItems.length ? mergeCartItems(localAccountItems, guestItems) : localAccountItems;
      persistLocalCart(cart, user.uid);
      syncCartUI();
      return null;
    }

    let profile = null;
    try {
      profile = await ensureUserProfile(runtime, user, {}, false);
    } catch {
      // Continue with local user-scoped bag if profile doc read fails.
    }

    const remoteBag = parseRemoteBag(profile);
    const accountBase = remoteBag.hasRemoteBag
      ? remoteBag.items
      : (remoteBag.items.length ? mergeCartItems(remoteBag.items, localAccountItems) : localAccountItems);
    const merged = guestItems.length ? mergeCartItems(accountBase, guestItems) : accountBase;

    cart = merged;
    persistLocalCart(cart, user.uid);
    syncCartUI();

    if (guestItems.length || (!remoteBag.hasRemoteBag && merged.length)) {
      syncCartToFirestore(merged);
    }

    return profile;
  }

  function resetSessionBagToGuest(previousUid = getActiveCartUid()) {
    setActiveSessionUid("", false);
    savePendingSignupMeta(null);
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
      if (previousUid) {
        localStorage.removeItem(getCartStorageKey(previousUid));
      }
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
    cart = [];
    syncCartUI();
  }

  async function renderAccountEnquiries(runtime, user) {
    if (!accountEnquiryList) return;
    if (!user.emailVerified) {
      accountEnquiryList.innerHTML = `<li class="account-empty">Verify your email address to view your saved enquiries.</li>`;
      return;
    }
    try {
      const { db, dbMod } = runtime;
      const q = dbMod.query(
        dbMod.collection(db, "enquiries"),
        dbMod.where("uid", "==", user.uid),
        dbMod.limit(20)
      );
      const snap = await dbMod.getDocs(q);
      const items = [];
      snap.forEach(docSnap => items.push(docSnap.data()));

      items.sort((a, b) => {
        const ta = a.createdAt && typeof a.createdAt.toMillis === "function" ? a.createdAt.toMillis() : 0;
        const tb = b.createdAt && typeof b.createdAt.toMillis === "function" ? b.createdAt.toMillis() : 0;
        return tb - ta;
      });

      if (!items.length) {
        accountEnquiryList.innerHTML = `<li class="account-empty">No enquiries recorded on this account yet.</li>`;
        return;
      }

      accountEnquiryList.innerHTML = items.slice(0, 5).map(item => {
        const interest = escapeHtml(item.interest || "Product enquiry");
        const status = escapeHtml(item.status || "new");
        const count = Array.isArray(item.selected_items) ? item.selected_items.length : 0;
        const meta = count ? `${count} selected ${count === 1 ? "item" : "items"}` : "Direct enquiry";
        return `
          <li class="account-enquiry-item">
            <div class="account-enquiry-top">
              <strong>${interest}</strong>
              <span>${status}</span>
            </div>
            <small>${escapeHtml(meta)}${item.message ? ` — ${escapeHtml(String(item.message).slice(0, 90))}` : ""}</small>
          </li>`;
      }).join("");
    } catch {
      accountEnquiryList.innerHTML = `<li class="account-empty">Could not load enquiries right now.</li>`;
    }
  }

  async function renderSignedInView(runtime, user, preloadedProfile = null) {
    if (!authForm || !authAccountView) return;
    authForm.hidden = true;
    authAccountView.hidden = false;

    if (accountEmail) accountEmail.textContent = user.email || "—";
    let profile = preloadedProfile;
    if (!profile) {
      try {
        profile = await ensureUserProfile(runtime, user, {}, false);
      } catch {
        // Allow UI to still render from Firebase Auth user if Firestore rules block profile read.
      }
    }

    const verified = Boolean(user.emailVerified);
    const pendingMeta = !verified ? readPendingSignupMeta() : null;
    const displayName = (profile && profile.fullName) || user.displayName || (pendingMeta && pendingMeta.fullName) || "";
    const business = (profile && profile.businessName) || (pendingMeta && pendingMeta.businessName) || "";
    if (accountGreeting) {
      accountGreeting.textContent = displayName ? `Welcome, ${displayName}.` : "Your Tap~N~Rate account.";
    }
    if (accountBusiness) {
      accountBusiness.textContent = business || "Not set";
    }
    if (accountVerifyRow) {
      accountVerifyRow.hidden = false;
      accountVerifyRow.classList.toggle("is-verified", verified);
      if (accountVerifyText) {
        accountVerifyText.textContent = verified
          ? "Email verified"
          : "Verify your email to unlock Firestore sync";
      }
      if (verifyEmailBtn) {
        verifyEmailBtn.hidden = verified;
      }
      if (verifyRefreshBtn) {
        verifyRefreshBtn.hidden = verified;
      }
      const actionsWrap = accountVerifyRow.querySelector(".account-verify-actions");
      if (actionsWrap) {
        actionsWrap.hidden = verified;
      }
    }
    if (accountProfileForm) {
      if (accountProfileForm.elements.fullName) accountProfileForm.elements.fullName.value = displayName;
      if (accountProfileForm.elements.businessName) accountProfileForm.elements.businessName.value = business;
      const saveBtn = accountProfileForm.querySelector('button[type="submit"]');
      if (saveBtn) saveBtn.disabled = !verified;
    }

    renderAccountEnquiries(runtime, user);
  }

  let readyRuntime = null;
  let appliedRememberMode = null;
  let persistencePromise = null;
  let googleWarmupStarted = false;

  async function applyAuthPersistence(runtime, remember) {
    const mode = Boolean(remember);
    if (!runtime || (appliedRememberMode === mode && !persistencePromise)) return;
    if (persistencePromise && appliedRememberMode === mode) {
      await persistencePromise;
      return;
    }
    const task = runtime.authMod.setPersistence(runtime.auth, mode)
      .then(() => {
        appliedRememberMode = mode;
      })
      .finally(() => {
        if (persistencePromise === task) persistencePromise = null;
      });
    appliedRememberMode = mode;
    persistencePromise = task;
    await task;
  }

  function warmupGooglePopupAuth(runtime) {
    if (!runtime || !googleAuthBtn || googleWarmupStarted) return;
    googleWarmupStarted = true;
    if (runtime.appCheck && typeof runtime.appCheck.getToken === "function") {
      runtime.appCheck.getToken(false).catch(() => {});
    }
    const delegate = runtime.auth && runtime.auth._delegate;
    const resolver = delegate && delegate._popupRedirectResolver;
    if (resolver && typeof resolver._initialize === "function") {
      resolver._initialize(delegate)
        .then(() => {
          if (typeof resolver._originValidation === "function") {
            return resolver._originValidation(delegate);
          }
        })
        .catch(() => {});
    }
  }

  async function requireReadyRuntime() {
    if (readyRuntime) return readyRuntime;
    if (!getFirebaseConfig()) {
      setStatusElement(
        authStatus,
        "Configure your Firebase project keys in firebase-config.js before signing in.",
        "error"
      );
      return null;
    }
    try {
      const runtime = await loadFirebaseRuntime();
      if (runtime) readyRuntime = runtime;
      return runtime;
    } catch (error) {
      setStatusElement(authStatus, formatFirebaseAuthError(error), "error");
      return null;
    }
  }

  if (loginForm) {
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    const defaultBtnHtml = submitBtn ? submitBtn.innerHTML : "Sign in";

    loginForm.addEventListener("submit", async event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const email = String(data.get("email") || "").trim();
      const password = String(data.get("password") || "");

      if (!isValidEmail(email)) {
        setStatusElement(authStatus, "Please enter a valid email address.", "error");
        loginForm.elements.email.focus();
        return;
      }
      if (!password || password.length < 6) {
        setStatusElement(authStatus, "Please enter your password (at least 6 characters).", "error");
        loginForm.elements.password.focus();
        return;
      }

      const runtime = await requireReadyRuntime();
      if (!runtime) return;

      setButtonBusy(submitBtn, true, "Signing in...", defaultBtnHtml);
      setStatusElement(authStatus, "Signing you in...");
      const remember = Boolean(rememberMeCheckbox && rememberMeCheckbox.checked);
      try {
        await applyAuthPersistence(runtime, remember);
        const cred = await runtime.authMod.signInWithEmailAndPassword(runtime.auth, email, password);
        setActiveSessionUid(cred.user.uid, remember);
        await ensureUserProfile(runtime, cred.user, { provider: "password" }, false).catch(() => {});
        const nextUrl = getSafeRedirectTarget();
        if (nextUrl) {
          window.location.href = nextUrl;
          return;
        }
        setStatusElement(authStatus, "Signed in successfully.", "success");
      } catch (error) {
        setStatusElement(authStatus, await resolveFirebaseAuthError(runtime, error), "error");
      } finally {
        setButtonBusy(submitBtn, false, "", defaultBtnHtml);
      }
    });
  }

  if (signupForm) {
    const submitBtn = signupForm.querySelector('button[type="submit"]');
    const defaultBtnHtml = submitBtn ? submitBtn.innerHTML : "Create account";

    signupForm.addEventListener("submit", async event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const fullName = String(data.get("fullName") || "").trim().slice(0, 120);
      const businessName = String(data.get("businessName") || "").trim().slice(0, 120);
      const email = String(data.get("email") || "").trim().slice(0, 254);
      const password = String(data.get("password") || "");
      const confirmPassword = String(data.get("confirmPassword") || "");

      if (!fullName) {
        setStatusElement(authStatus, "Please enter your full name.", "error");
        signupForm.elements.fullName.focus();
        return;
      }
      if (hasUnsafeFormulaPrefix(fullName)) {
        setStatusElement(authStatus, "Full name cannot start with =, +, -, or @.", "error");
        signupForm.elements.fullName.focus();
        return;
      }
      if (businessName && hasUnsafeFormulaPrefix(businessName)) {
        setStatusElement(authStatus, "Business name cannot start with =, +, -, or @.", "error");
        signupForm.elements.businessName.focus();
        return;
      }
      if (!isValidEmail(email)) {
        setStatusElement(authStatus, "Please enter a valid email address.", "error");
        signupForm.elements.email.focus();
        return;
      }
      if (password.length < 6) {
        setStatusElement(authStatus, "Password must be at least 6 characters long.", "error");
        signupForm.elements.password.focus();
        return;
      }
      if (password !== confirmPassword) {
        setStatusElement(authStatus, "Passwords do not match.", "error");
        signupForm.elements.confirmPassword.focus();
        return;
      }

      const runtime = await requireReadyRuntime();
      if (!runtime) return;

      setButtonBusy(submitBtn, true, "Creating account...", defaultBtnHtml);
      setStatusElement(authStatus, "Creating your Tap~N~Rate account...");
      pendingSignupProfile = { fullName, businessName, email, provider: "password" };
      savePendingSignupMeta(pendingSignupProfile);
      try {
        await applyAuthPersistence(runtime, false);
        const cred = await runtime.authMod.createUserWithEmailAndPassword(runtime.auth, email, password);
        setActiveSessionUid(cred.user.uid, false);
        await runtime.authMod.updateProfile(cred.user, { displayName: fullName });
        if (typeof runtime.authMod.sendEmailVerification === "function") {
          runtime.authMod.sendEmailVerification(cred.user).catch(() => {});
          lastVerificationSentAt = Date.now();
        }
        const nextUrl = getSafeRedirectTarget();
        if (nextUrl) {
          window.location.href = nextUrl;
          return;
        }
        setStatusElement(authStatus, "Account created! Check your email for a verification link.", "success");
      } catch (error) {
        savePendingSignupMeta(null);
        setStatusElement(authStatus, await resolveFirebaseAuthError(runtime, error), "error");
      } finally {
        pendingSignupProfile = null;
        setButtonBusy(submitBtn, false, "", defaultBtnHtml);
      }
    });
  }

  if (rememberMeCheckbox) {
    rememberMeCheckbox.addEventListener("change", () => {
      if (readyRuntime && !currentFirebaseUser) {
        applyAuthPersistence(readyRuntime, Boolean(rememberMeCheckbox.checked)).catch(() => {});
      }
    });
  }

  if (googleAuthBtn) {
    const defaultGoogleHtml = googleAuthBtn.innerHTML;
    googleAuthBtn.addEventListener("click", async () => {
      const remember = Boolean(rememberMeCheckbox && rememberMeCheckbox.checked);
      let runtime = readyRuntime;
      let popupPromise = null;

      try {
        // Call signInWithPopup synchronously in the click call stack when runtime and persistence
        // are already warmed so browser transient user activation does not expire before window.open().
        if (runtime && appliedRememberMode === remember && !persistencePromise) {
          const provider = new runtime.authMod.GoogleAuthProvider();
          popupPromise = runtime.authMod.signInWithPopup(runtime.auth, provider);
        }

        if (!popupPromise && !runtime) {
          runtime = await requireReadyRuntime();
          if (!runtime) return;
        }

        setButtonBusy(googleAuthBtn, true, "Connecting to Google...", defaultGoogleHtml);
        setStatusElement(authStatus, "Opening Google sign-in...");

        if (!popupPromise) {
          await applyAuthPersistence(runtime, remember);
          const provider = new runtime.authMod.GoogleAuthProvider();
          popupPromise = runtime.authMod.signInWithPopup(runtime.auth, provider);
        }

        const cred = await popupPromise;
        setActiveSessionUid(cred.user.uid, remember);
        await ensureUserProfile(runtime, cred.user, { provider: "google" }, false).catch(() => {});
        const nextUrl = getSafeRedirectTarget();
        if (nextUrl) {
          window.location.href = nextUrl;
          return;
        }
        setStatusElement(authStatus, "Signed in with Google.", "success");
      } catch (error) {
        setStatusElement(authStatus, await resolveFirebaseAuthError(runtime, error), "error");
      } finally {
        setButtonBusy(googleAuthBtn, false, "", defaultGoogleHtml);
      }
    });
  }

  if (forgotPasswordBtn && loginForm) {
    forgotPasswordBtn.addEventListener("click", async () => {
      const email = String(loginForm.elements.email ? loginForm.elements.email.value : "").trim();
      if (!isValidEmail(email)) {
        setStatusElement(authStatus, "Enter your email address above first to receive a reset link.", "error");
        if (loginForm.elements.email) loginForm.elements.email.focus();
        return;
      }
      const runtime = await requireReadyRuntime();
      if (!runtime) return;

      setStatusElement(authStatus, "Sending password reset email...");
      try {
        await runtime.authMod.sendPasswordResetEmail(runtime.auth, email);
        setStatusElement(authStatus, `Password reset link sent to ${email}.`, "success");
      } catch (error) {
        setStatusElement(authStatus, await resolveFirebaseAuthError(runtime, error), "error");
      }
    });
  }

  if (accountProfileForm) {
    const saveBtn = accountProfileForm.querySelector('button[type="submit"]');
    const defaultSaveHtml = saveBtn ? saveBtn.innerHTML : "Save profile";

    accountProfileForm.addEventListener("submit", async event => {
      event.preventDefault();
      if (!currentFirebaseUser) return;
      if (!currentFirebaseUser.emailVerified) {
        setStatusElement(accountStatus, "Please verify your email first before saving to Cloud Firestore.", "error");
        return;
      }
      const data = new FormData(event.currentTarget);
      const fullName = String(data.get("fullName") || "").trim().slice(0, 120);
      const businessName = String(data.get("businessName") || "").trim().slice(0, 120);

      if (!fullName) {
        setStatusElement(accountStatus, "Please enter your full name.", "error");
        accountProfileForm.elements.fullName.focus();
        return;
      }
      if (hasUnsafeFormulaPrefix(fullName) || (businessName && hasUnsafeFormulaPrefix(businessName))) {
        setStatusElement(accountStatus, "Name fields cannot start with =, +, -, or @.", "error");
        return;
      }

      const runtime = await loadFirebaseRuntime().catch(() => null);
      if (!runtime) return;

      setButtonBusy(saveBtn, true, "Saving...", defaultSaveHtml);
      try {
        await runtime.authMod.updateProfile(currentFirebaseUser, { displayName: fullName });
        await ensureUserProfile(runtime, currentFirebaseUser, { fullName, businessName }, true);
        if (accountGreeting) accountGreeting.textContent = `Welcome, ${fullName}.`;
        if (accountBusiness) accountBusiness.textContent = businessName || "Not set";
        updateHeaderAuthUI(currentFirebaseUser);
        setStatusElement(accountStatus, "Profile saved to Cloud Firestore.", "success");
      } catch {
        setStatusElement(accountStatus, "Could not save profile right now. Please try again.", "error");
      } finally {
        setButtonBusy(saveBtn, false, "", defaultSaveHtml);
      }
    });
  }

  if (verifyEmailBtn) {
    verifyEmailBtn.addEventListener("click", async () => {
      if (!currentFirebaseUser) return;
      const waitSec = Math.ceil((60000 - (Date.now() - lastVerificationSentAt)) / 1000);
      if (waitSec > 0) {
        setStatusElement(accountStatus, `Please wait ${waitSec}s before requesting another link.`, "error");
        return;
      }
      const runtime = await loadFirebaseRuntime().catch(() => null);
      if (!runtime || typeof runtime.authMod.sendEmailVerification !== "function") return;
      verifyEmailBtn.disabled = true;
      try {
        await runtime.authMod.sendEmailVerification(currentFirebaseUser);
        lastVerificationSentAt = Date.now();
        setStatusElement(accountStatus, `Verification link sent to ${currentFirebaseUser.email}.`, "success");
      } catch (error) {
        setStatusElement(accountStatus, await resolveFirebaseAuthError(runtime, error), "error");
      } finally {
        verifyEmailBtn.disabled = false;
      }
    });
  }

  if (verifyRefreshBtn) {
    verifyRefreshBtn.addEventListener("click", async () => {
      if (!currentFirebaseUser) return;
      const runtime = await loadFirebaseRuntime().catch(() => null);
      if (!runtime || typeof runtime.authMod.reloadUser !== "function") return;
      verifyRefreshBtn.disabled = true;
      try {
        await runtime.authMod.reloadUser(currentFirebaseUser);
        if (currentFirebaseUser.emailVerified) {
          const profile = await syncAccountBagOnAuth(runtime, currentFirebaseUser);
          await renderSignedInView(runtime, currentFirebaseUser, profile);
          setStatusElement(accountStatus, "Email verified! Your profile and bag are now synced.", "success");
        } else {
          setStatusElement(accountStatus, "Not verified yet. Open the link sent to your email and try again.", "error");
        }
      } catch (error) {
        setStatusElement(accountStatus, await resolveFirebaseAuthError(runtime, error), "error");
      } finally {
        verifyRefreshBtn.disabled = false;
      }
    });
  }

  if (signOutBtn) {
    signOutBtn.addEventListener("click", async () => {
      const prevUid = currentFirebaseUser ? currentFirebaseUser.uid : getActiveCartUid();
      const runtime = await loadFirebaseRuntime().catch(() => null);
      if (!runtime) return;
      await runtime.authMod.signOut(runtime.auth);
      appliedRememberMode = null;
      persistencePromise = null;
      resetSessionBagToGuest(prevUid);
      if (googleAuthBtn) {
        applyAuthPersistence(runtime, Boolean(rememberMeCheckbox && rememberMeCheckbox.checked)).catch(() => {});
      }
      setStatusElement(authStatus, "You have been signed out.", "success");
    });
  }

  if (hasConfig && !(window.location && window.location.protocol === "file:")) {
    loadFirebaseRuntime()
      .then(runtime => {
        if (!runtime) return;
        readyRuntime = runtime;
        if (googleAuthBtn) {
          warmupGooglePopupAuth(runtime);
        }
        runtime.authMod.onAuthStateChanged(runtime.auth, async user => {
          updateHeaderAuthUI(user);
          if (user) {
            const profile = await syncAccountBagOnAuth(runtime, user);
            if (authForm && authAccountView) {
              renderSignedInView(runtime, user, profile);
            }
          } else {
            const prevUid = getActiveCartUid();
            if (prevUid) {
              resetSessionBagToGuest(prevUid);
            }
            if (googleAuthBtn && appliedRememberMode === null) {
              applyAuthPersistence(runtime, Boolean(rememberMeCheckbox && rememberMeCheckbox.checked)).catch(() => {});
            }
            if (authForm && authAccountView) {
              authForm.hidden = false;
              authAccountView.hidden = true;
            }
          }
        });
      })
      .catch(() => {
        // Keep page functional even if Firebase CDN cannot be reached offline.
      });
  }
}

initFirebaseAuthAndAccount();
