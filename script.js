// ===== STATE & BACKEND =====
let state = {
    adminLogin: "admin",
    adminPass: "admin123",
    prices: { Normal: 5000, Pro: 8000, VIP: 12000, Stream: 15000 },
    cardNumber: "8600 1234 5678 9012",
    cardName: "NEYROX GAME CLUB",
    menuItems: [
        {
            id: 1,
            name: "Cheese Burger",
            cat: "Ovqat",
            price: 25000,
            desc: "Qo'sh patty, pishloq, sabzavot",
        },
        {
            id: 2,
            name: "Hot Dog",
            cat: "Ovqat",
            price: 15000,
            desc: "Sosiska, ketchup, gorchitsa",
        },
        {
            id: 3,
            name: "Shawarma",
            cat: "Ovqat",
            price: 20000,
            desc: "Go'sht, sabzavot, sous",
        },
        {
            id: 4,
            name: "Chips Lay's",
            cat: "Snack",
            price: 8000,
            desc: "Turli xil ta'mlar",
        },
        {
            id: 5,
            name: "Donut",
            cat: "Desert",
            price: 7000,
            desc: "Glazur qoplangan, fresh",
        },
        {
            id: 6,
            name: "Energy Drink",
            cat: "Ichimlik",
            price: 12000,
            desc: "Red Bull / Monster",
        },
        {
            id: 7,
            name: "Pepsi 0.5L",
            cat: "Ichimlik",
            price: 6000,
            desc: "Muzli, plastik",
        },
        {
            id: 8,
            name: "Kofe",
            cat: "Hot Drinks",
            price: 9000,
            desc: "Kapuchino / Americano",
        },
        {
            id: 9,
            name: "Choy",
            cat: "Hot Drinks",
            price: 5000,
            desc: "Ko'k choy",
        },
    ],
    gallery: [
        { id: 1, url: "", label: "Gaming Zal (keng ko'rinish)", large: true },
        { id: 2, url: "", label: "Kompyuterlar qatori" },
        { id: 3, url: "", label: "Gaming kursisi" },
        { id: 4, url: "", label: "Ichimliklar bar" },
        { id: 5, url: "", label: "Tournament maydon" },
    ],
    nextMenuId: 10,
    bookings: [],
    foodOrders: [],
    nextBookId: 1,
    nextFoodId: 1,
};

// Load saved state
(function loadState() {
    try {
        const s = localStorage.getItem("nx_state_v2");
        if (s) {
            const p = JSON.parse(s);
            state = Object.assign({}, state, p);
            // ensure arrays exist
            if (!Array.isArray(state.bookings)) state.bookings = [];
            if (!Array.isArray(state.foodOrders)) state.foodOrders = [];
        }
    } catch (e) {}
})();

function save() {
    try {
        localStorage.setItem("nx_state_v2", JSON.stringify(state));
    } catch (e) {}
}

// ===== COMPUTERS =====
const computers = [];
for (let i = 1; i <= 30; i++)
    computers.push({
        id: i,
        name: `PC #${i}`,
        type: "Normal",
        specs: "GTX 1660 · 16GB · 144Hz",
        status: "available",
        phone: "",
    });
for (let i = 31; i <= 37; i++)
    computers.push({
        id: i,
        name: `VIP #${i - 30}`,
        type: "VIP",
        specs: "RTX 3070 · 32GB · 165Hz · VIP Zona",
        status: "available",
        phone: "",
    });
computers.push({
    id: 38,
    name: "Pro PC #1",
    type: "Pro",
    specs: "RTX 3060 · 16GB · 165Hz",
    status: "available",
    phone: "",
});
computers.push({
    id: 39,
    name: "Pro PC #2",
    type: "Pro",
    specs: "RTX 3060 · 16GB · 165Hz",
    status: "available",
    phone: "",
});
computers.push({
    id: 40,
    name: "Stream Zona",
    type: "Stream",
    specs: "RTX 4080 · 32GB · Streaming Pro",
    status: "available",
    phone: "",
});

// Sync busy from saved bookings
state.bookings.forEach((b) => {
    if (b.status === "active" || b.status === "reserved") {
        const pc = computers.find((c) => c.id === b.pcId);
        if (pc) {
            pc.status = b.status === "active" ? "busy" : "reserved";
            pc.phone = b.phone;
        }
    }
});

let currentUser = null,
    selectedPcId = null,
    selectedHours = 2;
let bookingFilter = "all",
    foodOrderFilter = "all",
    menuCatFilter = "Barchasi";
let selectedPayment = "cash"; // 'cash' or 'online'
let foodCart = {}; // { itemId: qty }
let currentActiveBooking = null; // user's active booking pc

// ===== AUTH =====
function guestLogin() {
    currentUser = { id: Date.now(), name: "Mehmon", role: "user" };
    showPage("user-panel");
    initUserPanel();
    showToast("Xush kelibsiz! 🎮", "success");
}
function showAdminLogin() {
    document.getElementById("admin-login-modal").classList.add("open");
}
function closeAdminLogin() {
    document.getElementById("admin-login-modal").classList.remove("open");
}
function adminLogin() {
    const l = document.getElementById("admin-login").value.trim();
    const p = document.getElementById("admin-pass").value.trim();
    if (l === state.adminLogin && p === state.adminPass) {
        currentUser = { id: 1, name: "Admin", role: "admin" };
        closeAdminLogin();
        showPage("admin-panel");
        initAdminPanel();
        showToast("Admin panelga xush kelibsiz 🛡️", "success");
    } else {
        showToast("Login yoki parol noto'g'ri", "error");
    }
}
function logout() {
    currentUser = null;
    foodCart = {};
    showPage("login-page");
}
function showPage(id) {
    document
        .querySelectorAll(".page")
        .forEach((p) => p.classList.remove("active"));
    document.getElementById(id).classList.add("active");
}

// ===== USER PANEL =====
function initUserPanel() {
    document.getElementById("user-avatar-nav").textContent = currentUser.name
        .slice(0, 2)
        .toUpperCase();
    document.getElementById("user-name-nav").textContent =
        currentUser.name.split(" ")[0];
    detectActiveBooking();
    renderGallery();
    renderUserStats();
    renderUserPcGrid();
    renderUserBookings();
    renderProfile();
    renderUserMenu();
    setupPhoneInput();
}

function detectActiveBooking() {
    // Check if user has an active booking
    const myActive = state.bookings.filter(
        (b) =>
            b.userId === currentUser.id &&
            (b.status === "active" || b.status === "reserved"),
    );
    currentActiveBooking = myActive.length
        ? myActive[myActive.length - 1]
        : null;
    updateFoodOrderBanner();
}

function updateFoodOrderBanner() {
    const banner = document.getElementById("food-order-banner");
    if (currentActiveBooking) {
        const pc = computers.find((c) => c.id === currentActiveBooking.pcId);
        document.getElementById("fob-pc-name").textContent =
            `${pc ? pc.name : "PC"} uchun buyurtma`;
        banner.style.display = "flex";
    } else {
        banner.style.display = "none";
    }
}

function setupPhoneInput() {
    const inp = document.getElementById("book-phone");
    if (!inp) return;
    inp.addEventListener("focus", function () {
        if (!this.value) this.value = "+998 ";
    });
    inp.addEventListener("input", function () {
        let v = this.value.replace(/\D/g, "");
        if (!v.startsWith("998")) v = "998" + v.replace(/^998/, "");
        v = v.slice(0, 12);
        let formatted = "+998";
        if (v.length > 3) formatted += " " + v.slice(3, 5);
        if (v.length > 5) formatted += " " + v.slice(5, 8);
        if (v.length > 8) formatted += " " + v.slice(8, 10);
        if (v.length > 10) formatted += " " + v.slice(10, 12);
        this.value = formatted;
    });
}

function renderUserStats() {
    const avail = computers.filter((c) => c.status === "available").length;
    const busy = computers.filter((c) => c.status === "busy").length;
    const vipAvail = computers.filter(
        (c) => c.type === "VIP" && c.status === "available",
    ).length;
    document.getElementById("user-stats-row").innerHTML = `
    <div class="stat-card"><div class="stat-num">${computers.length}</div><div class="stat-label">Jami kompyuter</div></div>
    <div class="stat-card"><div class="stat-num" style="color:var(--accent)">${avail}</div><div class="stat-label">Bo'sh</div></div>
    <div class="stat-card"><div class="stat-num" style="color:var(--danger)">${busy}</div><div class="stat-label">Band</div></div>
    <div class="stat-card"><div class="stat-num" style="color:var(--accent3)">${vipAvail}</div><div class="stat-label">VIP bo'sh</div></div>`;
}

function renderGallery() {
    const g = document.getElementById("gallery-grid");
    g.innerHTML = state.gallery
        .map(
            (item) => `
    <div class="gallery-item ${item.large ? "large" : ""}">
      ${
          item.url
              ? `<img src="${item.url}" alt="${item.label}"/><div class="overlay"></div>`
              : `<div class="gallery-placeholder"><div class="ph-icon">${item.large ? "🎮" : "🖥️"}</div><span>${item.label}</span></div>`
      }
    </div>`,
        )
        .join("");
}

function renderUserPcGrid() {
    const typeColors = {
        Normal: "var(--accent)",
        Pro: "var(--accent2)",
        VIP: "var(--accent3)",
        Stream: "#ff6b6b",
    };
    const typeLabels = {
        Normal: "NORMAL",
        Pro: "PRO",
        VIP: "⭐ VIP",
        Stream: "🎥 STREAM",
    };
    document.getElementById("user-pc-grid").innerHTML = computers
        .map((pc) => {
            const rate = state.prices[pc.type] || state.prices.Normal;
            const typeColor = typeColors[pc.type] || "var(--accent)";
            return `
    <div class="computer-card ${pc.status} ${pc.type === "VIP" ? "vip-card" : ""}">
      <div class="pc-type-badge" style="color:${typeColor}">${typeLabels[pc.type] || pc.type}</div>
      <div class="pc-number">${pc.name}</div>
      <div class="pc-status ${pc.status}">
        <span class="status-dot"></span>
        ${pc.status === "available" ? "Bo'sh" : pc.status === "busy" ? "Band" : "Rezerv"}
      </div>
      <div class="pc-specs">${pc.specs}<br/><b style="color:${typeColor}">${rate.toLocaleString()} so'm/soat</b></div>
      <button class="btn-book ${pc.type === "VIP" ? "btn-book-vip" : ""}" onclick="openBookModal(${pc.id})" ${pc.status !== "available" ? "disabled" : ""}>
        ${pc.status === "available" ? "Band Qilish" : "Mavjud Emas"}
      </button>
    </div>`;
        })
        .join("");
}

// ===== USER MENU =====
function renderUserMenu() {
    const cats = ["Barchasi", ...new Set(state.menuItems.map((i) => i.cat))];
    document.getElementById("menu-filter-btns").innerHTML = cats
        .map(
            (c) =>
                `<button class="menu-filter-btn ${menuCatFilter === c ? "active" : ""}" onclick="setMenuFilter('${c}')">${c}</button>`,
        )
        .join("");
    const items =
        menuCatFilter === "Barchasi"
            ? state.menuItems
            : state.menuItems.filter((i) => i.cat === menuCatFilter);
    document.getElementById("user-menu-grid").innerHTML = items
        .map((item) => {
            const qty = foodCart[item.id] || 0;
            return `
    <div class="menu-card">
      <div class="menu-cat-badge">${item.cat}</div>
      <div class="menu-name">${item.name}</div>
      <div class="menu-desc">${item.desc}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px;">
        <div class="menu-price">${item.price.toLocaleString()} <small>so'm</small></div>
        ${
            currentActiveBooking
                ? `
        <div class="qty-control">
          <button class="qty-btn" onclick="changeQty(${item.id},-1)">−</button>
          <span class="qty-num" id="qty-${item.id}">${qty}</span>
          <button class="qty-btn" onclick="changeQty(${item.id},1)">+</button>
        </div>`
                : `<span style="font-size:11px;color:var(--text2);">Bron kerak</span>`
        }
      </div>
    </div>`;
        })
        .join("");
    updateCartBadge();
}

function setMenuFilter(cat) {
    menuCatFilter = cat;
    renderUserMenu();
}

function changeQty(itemId, delta) {
    if (!currentActiveBooking) {
        showToast("Avval kompyuter bron qiling!", "error");
        return;
    }
    const cur = foodCart[itemId] || 0;
    const newQty = Math.max(0, cur + delta);
    if (newQty === 0) delete foodCart[itemId];
    else foodCart[itemId] = newQty;
    const el = document.getElementById("qty-" + itemId);
    if (el) el.textContent = newQty;
    updateCartBadge();
}

function updateCartBadge() {
    const total = Object.values(foodCart).reduce((s, q) => s + q, 0);
    const badge = document.getElementById("cart-badge");
    if (badge) badge.textContent = total;
}

function openFoodCart() {
    if (!Object.keys(foodCart).length) {
        showToast("Savatcha bo'sh!", "error");
        return;
    }
    const pc = computers.find((c) => c.id === currentActiveBooking.pcId);
    document.getElementById("food-modal-pc").textContent =
        `📍 ${pc ? pc.name : "PC"} uchun buyurtma`;
    renderFoodCartItems();
    document.getElementById("food-modal").classList.add("open");
}

function closeFoodModal() {
    document.getElementById("food-modal").classList.remove("open");
}

function renderFoodCartItems() {
    let total = 0;
    const html = Object.entries(foodCart)
        .map(([id, qty]) => {
            const item = state.menuItems.find((i) => i.id === parseInt(id));
            if (!item) return "";
            const sub = item.price * qty;
            total += sub;
            return `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border);">
            <div>
                <div style="font-weight:700;">${item.name}</div>
                <div style="font-size:12px;color:var(--text2);">${item.price.toLocaleString()} × ${qty}</div>
            </div>
            <div style="font-family:Orbitron,sans-serif;color:var(--accent);font-size:14px;">${sub.toLocaleString()} so'm</div>
        </div>`;
        })
        .join("");
    document.getElementById("food-cart-items").innerHTML = html;
    document.getElementById("food-cart-total").textContent =
        total.toLocaleString() + " so'm";
}

function submitFoodOrder() {
    if (!Object.keys(foodCart).length) {
        showToast("Savatcha bo'sh!", "error");
        return;
    }
    const note = document.getElementById("food-note").value.trim();
    const items = Object.entries(foodCart).map(([id, qty]) => {
        const item = state.menuItems.find((i) => i.id === parseInt(id));
        return { id: parseInt(id), name: item.name, qty, price: item.price };
    });
    const total = items.reduce((s, i) => s + i.price * i.qty, 0);
    const pc = computers.find((c) => c.id === currentActiveBooking.pcId);
    const order = {
        id: state.nextFoodId++,
        pcId: currentActiveBooking.pcId,
        pcName: pc ? pc.name : "PC",
        phone: currentActiveBooking.phone,
        items,
        total,
        note,
        status: "pending",
        time: new Date().toLocaleTimeString("uz-UZ", {
            hour: "2-digit",
            minute: "2-digit",
        }),
        date: new Date().toLocaleDateString("uz-UZ"),
    };
    state.foodOrders.push(order);
    save();
    foodCart = {};
    closeFoodModal();
    renderUserMenu();
    showToast(
        `Zakaz yuborildi! 🍔 ${pc ? pc.name : ""} ga yetkaziladi`,
        "success",
    );
}

// ===== BOOKINGS =====
function renderUserBookings() {
    const mine = state.bookings.filter((b) => b.userId === currentUser.id);
    if (!mine.length) {
        document.getElementById("user-booking-list").innerHTML =
            '<div style="text-align:center;color:var(--text2);padding:48px;">Bronlar yo\'q. Kompyuter band qiling! 🎮</div>';
        return;
    }
    const sMap = {
        active: "Faol",
        reserved: "Kutilmoqda",
        completed: "Tugagan",
        cancelled: "Bekor",
    };
    const bMap = {
        active: "badge-success",
        reserved: "badge-warning",
        completed: "",
        cancelled: "badge-danger",
    };
    document.getElementById("user-booking-list").innerHTML = [...mine]
        .reverse()
        .map((b) => {
            const pc = computers.find((c) => c.id === b.pcId);
            const payIcon = b.payMethod === "online" ? "💳" : "💵";
            return `<div class="booking-item">
      <div class="booking-info">
        <div class="booking-pc">${pc ? pc.name : "PC"}</div>
        <div class="booking-time">📅 ${b.date} · ⏱ ${b.start} · ${b.isVip ? "⭐ VIP (ochiq)" : b.duration + " soat"}</div>
        <div style="font-size:13px;color:var(--accent);margin-top:4px;">${b.price.toLocaleString()} so'm ${payIcon} ${b.payMethod === "online" ? "Onlayn" : "Naqt"}</div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span class="badge ${bMap[b.status]}">${sMap[b.status]}</span>
        ${b.status === "active" || b.status === "reserved" ? `<button class="btn-cancel" onclick="cancelMyBooking(${b.id})">Bekor qilish</button>` : ""}
      </div>
    </div>`;
        })
        .join("");
}

function cancelMyBooking(id) {
    const b = state.bookings.find((b) => b.id === id);
    if (b) {
        b.status = "cancelled";
        const pc = computers.find((c) => c.id === b.pcId);
        if (pc) {
            pc.status = "available";
            pc.phone = "";
        }
        save();
        detectActiveBooking();
        renderUserPcGrid();
        renderUserStats();
        renderUserBookings();
        renderProfile();
        showToast("Bron bekor qilindi", "info");
    }
}

function renderProfile() {
    const mine = state.bookings.filter(
        (b) => b.userId === currentUser.id && b.status !== "cancelled",
    );
    document.getElementById("profile-avatar").textContent = currentUser.name
        .slice(0, 2)
        .toUpperCase();
    document.getElementById("profile-name").textContent = currentUser.name;
    document.getElementById("ps-total").textContent = mine.length;
    document.getElementById("ps-hours").textContent = mine.reduce(
        (s, b) => s + b.duration,
        0,
    );
    document.getElementById("ps-spent").textContent = mine
        .reduce((s, b) => s + b.price, 0)
        .toLocaleString();
}

function userNav(view, el) {
    ["computers", "menu", "mybookings", "profile"].forEach((v) => {
        document.getElementById("view-" + v).style.display =
            v === view ? "block" : "none";
    });
    document.getElementById("user-hero").style.display =
        view === "computers" ? "block" : "none";
    document
        .querySelectorAll("#user-panel .nav-link")
        .forEach((n) => n.classList.remove("active"));
    if (el) el.classList.add("active");
    if (view === "menu") {
        detectActiveBooking();
        renderUserMenu();
    }
    if (view === "mybookings") renderUserBookings();
}

// ===== BOOKING MODAL =====
function openBookModal(pcId) {
    selectedPcId = pcId;
    selectedHours = 2;
    selectedPayment = "cash";
    const pc = computers.find((c) => c.id === pcId);
    document.getElementById("modal-title").textContent =
        `${pc.name} — Band Qilish`;

    // Time options + VIP (open-ended) button
    const opts = document.getElementById("time-opts");
    opts.innerHTML =
        [1, 2, 3, 4, 5, 6]
            .map(
                (h) =>
                    `<button class="time-opt ${h === 2 ? "selected" : ""}" onclick="selectTime(${h})">${h} soat</button>`,
            )
            .join("") +
        `<button class="time-opt vip-time-opt" id="vip-time-btn" onclick="selectVipTime()">⭐ VIP<br/><span style="font-size:10px;opacity:.7;">Hohlaganicha</span></button>`;

    updateModalPrice();

    // Payment section: hide for VIP
    const paySection = document.getElementById("payment-section");
    if (pc.type === "VIP") {
        paySection.style.display = "none";
        selectedPayment = "cash"; // VIP always cash at desk
    } else {
        paySection.style.display = "block";
        document.getElementById("card-info-block").style.display = "none";
        document
            .querySelectorAll(".pay-opt")
            .forEach((o) => o.classList.remove("selected"));
        document.getElementById("pay-opt-cash").classList.add("selected");
    }

    const now = new Date();
    document.getElementById("book-date").value = now
        .toISOString()
        .split("T")[0];
    document.getElementById("book-date").min = now.toISOString().split("T")[0];
    document.getElementById("book-time").value =
        String(now.getHours()).padStart(2, "0") +
        ":" +
        String(now.getMinutes()).padStart(2, "0");
    document.getElementById("book-phone").value = "+998 ";

    document.getElementById("book-modal").classList.add("open");
}

function closeModal() {
    document.getElementById("book-modal").classList.remove("open");
}

let isVipMode = false;

function selectTime(h) {
    isVipMode = false;
    selectedHours = h;
    document
        .querySelectorAll(".time-opt")
        .forEach((el) => el.classList.remove("selected"));
    // find button with this hour
    document.querySelectorAll(".time-opt:not(.vip-time-opt)").forEach((el) => {
        if (parseInt(el.textContent) === h) el.classList.add("selected");
    });
    updateModalPrice();
}

function selectVipTime() {
    isVipMode = true;
    selectedHours = 0; // open-ended
    document
        .querySelectorAll(".time-opt")
        .forEach((el) => el.classList.remove("selected"));
    document.getElementById("vip-time-btn").classList.add("selected");
    const pc = computers.find((c) => c.id === selectedPcId);
    const rate = state.prices[pc ? pc.type : "Normal"] || state.prices.Normal;
    document.getElementById("modal-price").textContent =
        rate.toLocaleString() + " so'm/soat";
    document.getElementById("modal-price-note").textContent =
        "O'ynab bo'lgach to'lov · " + rate.toLocaleString() + " so'm/soat";
    // VIP mode: hide online payment (pay after)
    document.getElementById("payment-section").style.display = "none";
    selectedPayment = "cash";
}

function updateModalPrice() {
    const pc = computers.find((c) => c.id === selectedPcId);
    if (!pc) return;
    const rate = state.prices[pc.type] || state.prices.Normal;
    const total = rate * selectedHours;
    document.getElementById("modal-price").textContent =
        total.toLocaleString() + " so'm";
    document.getElementById("modal-price-note").textContent =
        `${selectedHours} soat × ${rate.toLocaleString()} so'm`;
}

function selectPayment(method) {
    selectedPayment = method;
    document
        .querySelectorAll(".pay-opt")
        .forEach((o) => o.classList.remove("selected"));
    document.getElementById("pay-opt-" + method).classList.add("selected");
    const cardBlock = document.getElementById("card-info-block");
    if (method === "online") {
        cardBlock.style.display = "block";
        document.getElementById("card-display-num").textContent =
            state.cardNumber || "8600 0000 0000 0000";
        document.getElementById("card-display-name").textContent =
            state.cardName || "NEYROX GAME CLUB";
    } else {
        cardBlock.style.display = "none";
    }
}

function confirmBooking() {
    const phone = document.getElementById("book-phone").value.trim();
    const date = document.getElementById("book-date").value;
    const time = document.getElementById("book-time").value;
    const note = document.getElementById("book-note").value.trim();

    if (!phone || phone.replace(/\D/g, "").length < 12) {
        showToast("To'liq telefon raqam kiriting!", "error");
        return;
    }
    if (!date || !time) {
        showToast("Kelish sanasi va vaqtini kiriting!", "error");
        return;
    }
    if (!isVipMode && selectedHours < 1) {
        showToast("Soat tanlang!", "error");
        return;
    }

    const pc = computers.find((c) => c.id === selectedPcId);
    if (!pc) return;
    const rate = state.prices[pc.type] || state.prices.Normal;

    const b = {
        id: state.nextBookId++,
        userId: currentUser.id,
        name: currentUser.name,
        pcId: pc.id,
        phone,
        start: time,
        duration: isVipMode ? "VIP" : selectedHours,
        price: isVipMode ? 0 : rate * selectedHours, // VIP: price calculated after
        status: "active",
        date,
        note,
        payMethod: "cash", // VIP always cash after; others set by user
        isVip: isVipMode,
        vipRate: rate,
        type: pc.type,
    };
    if (!isVipMode) b.payMethod = selectedPayment;
    state.bookings.push(b);
    pc.status = "busy";
    pc.phone = phone; // store on pc for admin to see

    save();
    closeModal();
    detectActiveBooking();
    renderUserPcGrid();
    renderUserStats();
    renderUserBookings();
    renderProfile();

    const payMsg = isVipMode
        ? "VIP rejim — o'ynab bo'lgach to'lov"
        : selectedPayment === "online"
          ? "Onlayn to'lov tasdiqlandi"
          : "Kelganda naqt to'laysiz";
    showToast(`${pc.name} band qilindi! ${payMsg}`, "success");
}

// ===== ADMIN PANEL =====
function initAdminPanel() {
    renderAdminStats();
    renderAdminRecentBookings();
    renderAdminPcGrid();
    renderAdminAllBookings();
    renderAdminFoodOrders();
    renderAdminMenuList();
    renderGalleryAdmin();
    renderReports();
}

function renderAdminStats() {
    const revenue = state.bookings
        .filter((b) => b.status === "completed" || b.status === "active")
        .reduce((s, b) => s + b.price, 0);
    const active = state.bookings.filter((b) => b.status === "active").length;
    const busy = computers.filter((c) => c.status === "busy").length;
    const pendingFood = state.foodOrders.filter(
        (o) => o.status === "pending",
    ).length;
    document.getElementById("admin-stats-row").innerHTML = `
    <div class="admin-stat"><div class="admin-stat-icon">💰</div><div class="admin-stat-val" style="color:var(--accent)">${revenue.toLocaleString()}</div><div class="admin-stat-lbl">Jami daromad (so'm)</div></div>
    <div class="admin-stat"><div class="admin-stat-icon">🖥️</div><div class="admin-stat-val">${busy}/${computers.length}</div><div class="admin-stat-lbl">Band kompyuterlar</div></div>
    <div class="admin-stat"><div class="admin-stat-icon">📅</div><div class="admin-stat-val" style="color:var(--accent2)">${active}</div><div class="admin-stat-lbl">Faol bronlar</div></div>
    <div class="admin-stat"><div class="admin-stat-icon">🍔</div><div class="admin-stat-val" style="color:var(--accent3)">${pendingFood}</div><div class="admin-stat-lbl">Kutilgan zakazlar</div></div>`;
}

function renderAdminRecentBookings() {
    const sColor = {
        active: "badge-success",
        reserved: "badge-warning",
        completed: "",
        cancelled: "badge-danger",
    };
    const sTxt = {
        active: "Faol",
        reserved: "Kutilmoqda",
        completed: "Tugagan",
        cancelled: "Bekor",
    };
    document.getElementById("admin-recent-bookings").innerHTML = [
        ...state.bookings,
    ]
        .reverse()
        .slice(0, 8)
        .map((b) => {
            const pc = computers.find((c) => c.id === b.pcId);
            const payIcon = b.payMethod === "online" ? "💳" : "💵";
            // Phone shown as clickable link for admin only
            return `<tr>
            <td>${b.name}</td>
            <td>${pc ? pc.name : "—"}</td>
            <td><a href="tel:${b.phone.replace(/\s/g, "")}" class="admin-phone-link" title="Qo'ng'iroq qilish">📞 ${b.phone}</a></td>
            <td>${b.date} ${b.start}</td>
            <td>${b.duration} soat</td>
            <td style="color:var(--accent)">${b.price.toLocaleString()} so'm</td>
            <td>${payIcon} ${b.payMethod === "online" ? "Onlayn" : "Naqt"}</td>
            <td><span class="badge ${sColor[b.status]}">${sTxt[b.status]}</span></td>
        </tr>`;
        })
        .join("");
}

function renderAdminPcGrid() {
    const typeColors = {
        Normal: "var(--accent)",
        Pro: "var(--accent2)",
        VIP: "var(--accent3)",
        Stream: "#ff6b6b",
    };
    document.getElementById("admin-pc-grid").innerHTML = computers
        .map((pc) => {
            const col = typeColors[pc.type] || "var(--accent)";
            return `
    <div class="admin-pc-card">
      <div class="admin-pc-type" style="color:${col}">${pc.type}</div>
      <div class="admin-pc-num">${pc.name}</div>
      <div class="admin-pc-status-dot ${pc.status}"></div>
      <div style="font-size:12px;color:var(--text2);">${pc.status === "available" ? "Bo'sh" : pc.status === "busy" ? "Band" : "Rezerv"}</div>
      ${pc.phone ? `<a href="tel:${pc.phone.replace(/\s/g, "")}" class="admin-pc-phone" title="Qo'ng'iroq qilish">📞 ${pc.phone}</a>` : ""}
      <div class="admin-pc-actions">
        ${pc.status === "busy" ? `<button class="btn-xs" onclick="adminFreePc(${pc.id})">Bo'shat</button>` : ""}
        ${pc.status === "available" ? `<button class="btn-xs" onclick="adminBlockPc(${pc.id})">Bloklash</button>` : ""}
      </div>
    </div>`;
        })
        .join("");
}

function adminFreePc(id) {
    const pc = computers.find((c) => c.id === id);
    if (pc) {
        pc.status = "available";
        pc.phone = "";
        // Complete active bookings for this pc
        state.bookings
            .filter((b) => b.pcId === id && b.status === "active")
            .forEach((b) => (b.status = "completed"));
        save();
        renderAdminPcGrid();
        renderAdminStats();
        renderAdminRecentBookings();
        showToast(pc.name + " bo'shatildi ✓", "success");
    }
}
function adminBlockPc(id) {
    const pc = computers.find((c) => c.id === id);
    if (pc) {
        pc.status = "busy";
        save();
        renderAdminPcGrid();
        renderAdminStats();
        showToast(pc.name + " bloklandi", "info");
    }
}

function renderAdminAllBookings() {
    const filtered =
        bookingFilter === "all"
            ? state.bookings
            : state.bookings.filter((b) => b.status === bookingFilter);
    const sColor = {
        active: "badge-success",
        reserved: "badge-warning",
        completed: "",
        cancelled: "badge-danger",
    };
    const sTxt = {
        active: "Faol",
        reserved: "Kutilmoqda",
        completed: "Tugagan",
        cancelled: "Bekor",
    };
    document.getElementById("admin-all-bookings").innerHTML = [...filtered]
        .reverse()
        .map((b) => {
            const pc = computers.find((c) => c.id === b.pcId);
            const payIcon = b.payMethod === "online" ? "💳" : "💵";
            return `<tr>
            <td>#${b.id}</td>
            <td>${b.name}</td>
            <td>${pc ? pc.name : "—"} <span style="font-size:10px;color:var(--accent3)">${b.type || ""}</span></td>
            <td><a href="tel:${b.phone.replace(/\s/g, "")}" class="admin-phone-link">📞 ${b.phone}</a></td>
            <td>${b.date} ${b.start}</td>
            <td>${b.duration} soat</td>
            <td style="color:var(--accent)">${b.price.toLocaleString()} so'm</td>
            <td>${payIcon} ${b.payMethod === "online" ? "Onlayn" : "Naqt"}</td>
            <td><span class="badge ${sColor[b.status]}">${sTxt[b.status]}</span></td>
            <td>${b.status === "active" || b.status === "reserved" ? `<button class="btn-sm danger" onclick="adminCancelBooking(${b.id})">Bekor</button>` : "—"}</td>
        </tr>`;
        })
        .join("");
}
function filterBookings(f) {
    bookingFilter = f;
    renderAdminAllBookings();
}
function adminCancelBooking(id) {
    const b = state.bookings.find((b) => b.id === id);
    if (b) {
        b.status = "cancelled";
        const pc = computers.find((c) => c.id === b.pcId);
        if (pc) {
            pc.status = "available";
            pc.phone = "";
        }
        save();
        renderAdminAllBookings();
        renderAdminPcGrid();
        renderAdminStats();
        renderAdminRecentBookings();
        showToast("Bron bekor qilindi", "info");
    }
}

// ===== FOOD ORDERS ADMIN =====
function renderAdminFoodOrders() {
    const filtered =
        foodOrderFilter === "all"
            ? state.foodOrders
            : state.foodOrders.filter((o) => o.status === foodOrderFilter);
    const sColor = { pending: "badge-warning", done: "badge-success" };
    const sTxt = { pending: "Kutilmoqda", done: "Bajarildi" };
    document.getElementById("admin-food-orders-list").innerHTML =
        [...filtered]
            .reverse()
            .map((o) => {
                const itemsStr = o.items
                    .map((i) => `${i.name} x${i.qty}`)
                    .join(", ");
                return `<tr>
            <td>#${o.id}</td>
            <td><b>${o.pcName}</b></td>
            <td><a href="tel:${o.phone.replace(/\s/g, "")}" class="admin-phone-link">📞 ${o.phone}</a></td>
            <td style="max-width:200px;">${itemsStr}${o.note ? ` · <i style="color:var(--text2)">${o.note}</i>` : ""}</td>
            <td style="color:var(--accent3)">${o.total.toLocaleString()} so'm</td>
            <td style="color:var(--text2)">${o.date} ${o.time}</td>
            <td><span class="badge ${sColor[o.status]}">${sTxt[o.status]}</span></td>
            <td>${o.status === "pending" ? `<button class="btn-sm success" onclick="markFoodDone(${o.id})">✓ Bajarildi</button>` : "—"}</td>
        </tr>`;
            })
            .join("") ||
        `<tr><td colspan="8" style="text-align:center;color:var(--text2);padding:32px;">Zakazlar yo'q</td></tr>`;
}
function filterFoodOrders(f) {
    foodOrderFilter = f;
    renderAdminFoodOrders();
}
function markFoodDone(id) {
    const o = state.foodOrders.find((o) => o.id === id);
    if (o) {
        o.status = "done";
        save();
        renderAdminFoodOrders();
        renderAdminStats();
        showToast("Zakaz bajarildi ✓", "success");
    }
}

// ===== MENU ADMIN =====
function renderAdminMenuList() {
    document.getElementById("admin-menu-list").innerHTML = state.menuItems
        .map(
            (item) => `
    <div class="admin-menu-item">
      <div class="ami-info">
        <div class="ami-name">${item.name}</div>
        <div class="ami-cat">${item.cat}</div>
        <div class="ami-desc">${item.desc}</div>
      </div>
      <div class="ami-price-wrap">
        <input class="price-edit-input" type="number" value="${item.price}" id="mprice_${item.id}" min="0"/>
        <span style="font-size:12px;color:var(--text2);">so'm</span>
        <button class="btn-save-p" onclick="saveMenuPrice(${item.id})">Saqlash</button>
        <button class="btn-del-item" onclick="deleteMenuItem(${item.id})">O'chir</button>
      </div>
    </div>`,
        )
        .join("");
}
function saveMenuPrice(id) {
    const val = parseInt(document.getElementById("mprice_" + id).value);
    if (isNaN(val) || val < 0) return;
    const item = state.menuItems.find((i) => i.id === id);
    if (item) {
        item.price = val;
        save();
        renderUserMenu();
        showToast("Narx yangilandi ✓", "success");
    }
}
function deleteMenuItem(id) {
    state.menuItems = state.menuItems.filter((i) => i.id !== id);
    save();
    renderAdminMenuList();
    renderAdminStats();
    renderUserMenu();
    showToast("Taom o'chirildi", "info");
}
function addMenuItem() {
    const name = document.getElementById("new-item-name").value.trim();
    const cat = document.getElementById("new-item-cat").value;
    const price = parseInt(document.getElementById("new-item-price").value);
    const desc = document.getElementById("new-item-desc").value.trim() || "—";
    if (!name || isNaN(price)) {
        showToast("Nomi va narxini kiriting!", "error");
        return;
    }
    state.menuItems.push({ id: state.nextMenuId++, name, cat, price, desc });
    save();
    renderAdminMenuList();
    renderAdminStats();
    renderUserMenu();
    document.getElementById("new-item-name").value = "";
    document.getElementById("new-item-price").value = "";
    document.getElementById("new-item-desc").value = "";
    showToast(name + " qo'shildi ✓", "success");
}

// ===== GALLERY ADMIN =====
function renderGalleryAdmin() {
    document.getElementById("gallery-admin-list").innerHTML = state.gallery
        .map(
            (item, idx) => `
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
      <div style="width:60px;height:40px;background:var(--bg3);border:1px solid var(--border);border-radius:6px;overflow:hidden;flex-shrink:0;">
        ${item.url ? `<img src="${item.url}" style="width:100%;height:100%;object-fit:cover;"/>` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:18px;opacity:.3;">🖼️</div>`}
      </div>
      <input type="text" value="${item.url}" placeholder="Rasm URL..." oninput="updateGalleryUrl(${idx},this.value)" style="flex:1;background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:8px 12px;color:var(--text);font-family:Rajdhani,sans-serif;font-size:13px;outline:none;"/>
      <input type="text" value="${item.label}" placeholder="Tavsif..." oninput="updateGalleryLabel(${idx},this.value)" style="width:180px;background:var(--bg3);border:1px solid var(--border);border-radius:8px;padding:8px 12px;color:var(--text);font-family:Rajdhani,sans-serif;font-size:13px;outline:none;"/>
      <label style="display:flex;align-items:center;gap:6px;font-size:13px;color:var(--text2);cursor:pointer;"><input type="checkbox" ${item.large ? "checked" : ""} onchange="toggleLarge(${idx},this.checked)"/> Katta</label>
      <button class="btn-xs" style="color:var(--danger);border-color:rgba(239,68,68,.3);" onclick="removeGalleryItem(${idx})">✕</button>
    </div>`,
        )
        .join("");
}
function updateGalleryUrl(idx, url) {
    state.gallery[idx].url = url;
    save();
    renderGallery();
}
function updateGalleryLabel(idx, label) {
    state.gallery[idx].label = label;
    save();
}
function toggleLarge(idx, v) {
    state.gallery[idx].large = v;
    save();
    renderGallery();
}
function removeGalleryItem(idx) {
    state.gallery.splice(idx, 1);
    save();
    renderGallery();
    renderGalleryAdmin();
}
function addGallerySlot() {
    state.gallery.push({
        id: Date.now(),
        url: "",
        label: "Yangi rasm",
        large: false,
    });
    save();
    renderGallery();
    renderGalleryAdmin();
}

// ===== REPORTS =====
function renderReports() {
    const days = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];
    const today = new Date();
    const rev = days.map((_, i) => {
        const d = new Date(today);
        d.setDate(today.getDate() - (6 - i));
        const dateStr = d.toISOString().split("T")[0];
        return state.bookings
            .filter(
                (b) =>
                    b.date === dateStr &&
                    (b.status === "active" || b.status === "completed"),
            )
            .reduce((s, b) => s + b.price, 0);
    });
    const maxRev = Math.max(...rev, 1);
    document.getElementById("revenue-chart").innerHTML = rev.every(
        (r) => r === 0,
    )
        ? '<div style="text-align:center;color:var(--text2);padding:32px;font-size:13px;">Hozircha bronlar yo\'q</div>'
        : days
              .map(
                  (d, i) =>
                      `<div class="chart-bar-wrap"><div class="chart-bar-label"><span>${d}</span><span>${rev[i].toLocaleString()} so'm</span></div><div class="chart-bar-track"><div class="chart-bar-fill" style="width:${Math.round((rev[i] / maxRev) * 100)}%"></div></div></div>`,
              )
              .join("");
    document.getElementById("usage-chart").innerHTML = computers
        .slice(0, 12)
        .map(
            (pc) =>
                `<div class="chart-bar-wrap"><div class="chart-bar-label"><span>${pc.name}</span><span>${pc.status === "busy" ? "Band" : pc.status === "reserved" ? "Rezerv" : "Bo'sh"}</span></div><div class="chart-bar-track"><div class="chart-bar-fill" style="width:${pc.status === "busy" ? 100 : pc.status === "reserved" ? 50 : 0}%;background:${pc.status === "busy" ? "var(--danger)" : pc.status === "reserved" ? "var(--warning)" : "var(--accent)"}"></div></div></div>`,
        )
        .join("");
}

// ===== SETTINGS =====
function saveSettings() {
    state.prices.Normal =
        parseInt(document.getElementById("price-normal").value) || 5000;
    state.prices.Pro =
        parseInt(document.getElementById("price-pro").value) || 8000;
    state.prices.VIP =
        parseInt(document.getElementById("price-vip").value) || 12000;
    state.prices.Stream =
        parseInt(document.getElementById("price-stream").value) || 15000;
    const card = document.getElementById("sett-card").value.trim();
    const cardName = document.getElementById("sett-card-name").value.trim();
    if (card) state.cardNumber = card;
    if (cardName) state.cardName = cardName;
    const newLogin = document.getElementById("sett-login").value.trim();
    const newPass = document.getElementById("sett-pass").value.trim();
    if (newLogin) state.adminLogin = newLogin;
    if (newPass) state.adminPass = newPass;
    save();
    renderUserPcGrid();
    renderAdminPcGrid();
    showToast("Sozlamalar saqlandi ✓", "success");
}

function adminNav(view, el) {
    document
        .querySelectorAll(".admin-view")
        .forEach((v) => v.classList.remove("active"));
    document.getElementById("admin-" + view).classList.add("active");
    document
        .querySelectorAll(".sidebar-item")
        .forEach((s) => s.classList.remove("active"));
    if (el) el.classList.add("active");
    if (view === "menu-admin") renderAdminMenuList();
    if (view === "gallery-admin") renderGalleryAdmin();
    if (view === "reports") renderReports();
    if (view === "food-orders") renderAdminFoodOrders();
    if (view === "settings") {
        document.getElementById("price-normal").value = state.prices.Normal;
        document.getElementById("price-pro").value = state.prices.Pro;
        document.getElementById("price-vip").value = state.prices.VIP || 12000;
        document.getElementById("price-stream").value = state.prices.Stream;
        document.getElementById("sett-login").value = state.adminLogin;
        document.getElementById("sett-card").value = state.cardNumber || "";
        document.getElementById("sett-card-name").value = state.cardName || "";
    }
}

// ===== TOAST =====
function showToast(msg, type = "info") {
    const icons = { success: "✅", error: "❌", info: "ℹ️" };
    const t = document.createElement("div");
    t.className = `toast ${type}`;
    t.innerHTML = `<span class="toast-icon">${icons[type]}</span>${msg}`;
    document.getElementById("toast-container").appendChild(t);
    setTimeout(() => t.remove(), 3500);
}

// Ctrl+Shift+X → admin login
document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key === "X") {
        e.preventDefault();
        showAdminLogin();
    }
});
