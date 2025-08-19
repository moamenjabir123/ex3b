/*
  script.js
Authors: [moamen jaber ID:322836354 ,mohamed nasser ID:211580634 ]

  Description:
  Client-side JavaScript for the dynamic user-adapted shopping site.
  Handles:
    - Login and Registration
    - Logout
    - Shopping cart CRUD (Create, Read, Update, Delete)
    - Real-time total price calculation
  All operations communicate with the server via fetch API (JSON) and
  dynamically update the DOM without page reloads.
*/

/* -------------------- Logout -------------------- */
document.getElementById("logoutBtn")?.addEventListener("click", async () => {
    // Send logout request to server
    await fetch("/logout", { method: "POST" });
    // Redirect to login page
    window.location.href = "/";
});

/* -------------------- Load Cart Items -------------------- */
async function loadCart() {
    // Fetch cart items for current user
    const res = await fetch("/cart");
    const items = await res.json();
    const list = document.getElementById("cartList");
    let total = 0;
    list.innerHTML = "";

    items.forEach(i => {
        // Calculate total price
        total += i.quantity * i.price;

        // Create list item for each cart product
        const li = document.createElement("li");
        li.className = "list-group-item d-flex justify-content-between align-items-center";

        li.innerHTML = `
            <div class="d-flex align-items-center gap-2">
              <input type="number" min="1" value="${i.quantity}" style="width:60px;" class="form-control form-control-sm quantityInput">
              <span>${i.product} - ₪${i.price}</span>
            </div>
            <button class="btn btn-sm btn-danger">🗑️</button>
        `;

        // -------------------- Update Quantity --------------------
        li.querySelector(".quantityInput").addEventListener("change", async (e) => {
            let newQty = parseInt(e.target.value);
            if (newQty < 1) newQty = 1;
            await fetch(`/cart/${i.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ quantity: newQty })
            });
            loadCart(); // Reload cart to reflect changes
        });

        // -------------------- Delete Item --------------------
        li.querySelector("button").onclick = async () => {
            await fetch(`/cart/${i.id}`, { method: "DELETE" });
            loadCart(); // Reload cart after deletion
        };

        list.appendChild(li);
    });

    // Update total price in DOM
    document.getElementById("totalPrice").textContent = total.toFixed(2);
}

/* -------------------- Add New Cart Item -------------------- */
document.getElementById("cartForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());

    data.quantity = Number(data.quantity);
    data.price = Number(data.price);

    await fetch("/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    e.target.reset(); // Clear form fields
    loadCart(); // Reload cart to include new item
});

/* -------------------- Login -------------------- */
document.getElementById("loginForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    const res = await fetch("/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    const result = await res.json();
    if (result.success) {
        window.location.href = "/main"; // Redirect on success
    } else {
        alert("❌ " + result.error); // Show error on failure
    }
});

/* -------------------- Registration -------------------- */
document.getElementById("registerForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    const res = await fetch("/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    const result = await res.json();
    if (result.success) {
        alert("✅ Registration successful! Now log in.");
    } else {
        alert("❌ " + result.error);
    }
});

/* -------------------- Initial Load -------------------- */
// Automatically load cart items if on main page
if (window.location.pathname === "/main") loadCart();
