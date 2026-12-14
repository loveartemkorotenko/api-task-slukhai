const LIMIT = 10;

const loginForm = document.querySelector("#login-form");
const loginInput = document.querySelector("#login");
const passwordInput = document.querySelector("#password");
const loginError = document.querySelector("#login-error");
const main = document.querySelector("#main");
const userName = document.querySelector("#user-name");
const logoutButton = document.querySelector("#logout");
const productList = document.querySelector("#product-list");
const productsError = document.querySelector("#products-error");
const prevButton = document.querySelector("#prev");
const nextButton = document.querySelector("#next");
const pageIndicator = document.querySelector("#page-indicator");

let currentPage = 1;

// ---------- login and logout ----------

// token looks like header.payload.signature, we need the middle part
function getLoginFromToken(token) {
    const base64 = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    return payload.login;
}

function showLogin() {
    localStorage.removeItem("token");
    productList.replaceChildren();
    main.hidden = true;
    loginForm.hidden = false;
}

function showMain() {
    try {
        userName.textContent = getLoginFromToken(localStorage.getItem("token"));
    } catch (error) {
        // the token is broken
        showLogin();
        return;
    }

    loginForm.hidden = true;
    main.hidden = false;
    loadProducts(1);
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginError.textContent = "";

    try {
        const response = await fetch("/auth", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                login: loginInput.value,
                password: passwordInput.value,
            }),
        });
        const data = await response.json();

        if (!response.ok) {
            loginError.textContent = data.error;
            return;
        }

        localStorage.setItem("token", data.token);
        loginForm.reset();
        showMain();
    } catch (error) {
        loginError.textContent = "Server is unavailable";
    }
});

logoutButton.addEventListener("click", showLogin);

// ---------- products ----------

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

function createProductCard(product) {
    const card = createElement("article", "product-card", "");
    const button = createElement("button", "", "Add to cart");
    const hasDiscount = product.sale_price !== null && product.sale_price < product.price;

    if (product.is_featured) {
        card.classList.add("featured");
    }

    if (product.stock_quantity === 0) {
        card.classList.add("out-of-stock");
        card.append(createElement("span", "tag", "Sold out"));
        button.disabled = true;
    } else if (hasDiscount) {
        const percent = Math.round((1 - product.sale_price / product.price) * 100);
        card.append(createElement("span", "tag", `-${percent}%`));
    }

    card.append(createElement("h3", "", product.name));
    card.append(createElement("p", "", product.description));

    if (hasDiscount) {
        card.append(createElement("span", "old-price", `$${product.price}`));
        card.append(createElement("b", "", `$${product.sale_price}`));
    } else {
        card.append(createElement("b", "", `$${product.price}`));
    }

    card.append(createElement("p", "", `★ ${product.rating_average} (${product.rating_count} reviews)`));

    if (product.stock_quantity > 0) {
        card.append(createElement("p", "", `In stock: ${product.stock_quantity}`));
    }

    card.append(button);
    return card;
}

async function loadProducts(page) {
    productsError.textContent = "";
    prevButton.disabled = true;
    nextButton.disabled = true;

    try {
        const response = await fetch(`/api/products?page=${page}&limit=${LIMIT}`, {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });

        if (response.status === 401) {
            showLogin();
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error);
        }

        productList.replaceChildren(...result.data.map(createProductCard));

        currentPage = result.pagination.page;
        pageIndicator.textContent = `Page ${currentPage} of ${result.pagination.totalPages}`;
        prevButton.disabled = !result.pagination.hasPrev;
        nextButton.disabled = !result.pagination.hasNext;
    } catch (error) {
        productsError.textContent = `Failed to load products: ${error.message}`;
        prevButton.disabled = currentPage === 1;
        nextButton.disabled = false;
    }
}

prevButton.addEventListener("click", () => loadProducts(currentPage - 1));
nextButton.addEventListener("click", () => loadProducts(currentPage + 1));

// ---------- start ----------

if (localStorage.getItem("token")) {
    showMain();
} else {
    showLogin();
}