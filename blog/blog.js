
const supabaseClient = window.supabaseClient;

const articleGrid = document.getElementById("articleGrid");
const loadingMessage = document.getElementById("loadingMessage");
const articleListing = document.getElementById("articleListing");
const singleArticle = document.getElementById("singleArticle");
const articleDetails = document.getElementById("articleDetails");
const articleSearch = document.getElementById("articleSearch");
const categoryFilters = document.getElementById("categoryFilters");

let allArticles = [];
let activeCategory = "all";

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function safeImageURL(url) {
    if (!url) return "";
    try {
        const parsed = new URL(url);
        return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : "";
    } catch {
        return "";
    }
}

function formatDate(date) {
    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "";

    return parsed.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

function renderCategories() {
    const categories = [
        ...new Set(
            allArticles
                .map(article => (article.category || "General").trim())
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b));

    categoryFilters.innerHTML = `
        <button type="button"
            class="category-btn ${activeCategory === "all" ? "active" : ""}"
            data-category="all">
            All Articles
        </button>
        ${categories.map(category => `
            <button type="button"
                class="category-btn ${activeCategory === category ? "active" : ""}"
                data-category="${escapeHTML(category)}">
                ${escapeHTML(category)}
            </button>
        `).join("")}
    `;
}

function renderArticles() {
    const searchTerm = articleSearch.value.trim().toLowerCase();

    const filteredArticles = allArticles.filter(article => {
        const category = (article.category || "General").trim();

        const matchesCategory =
            activeCategory === "all" || category === activeCategory;

        const searchableText = [
            article.title,
            article.excerpt,
            article.content,
            category
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(searchTerm);

        return matchesCategory && matchesSearch;
    });

    articleGrid.replaceChildren();

    if (!filteredArticles.length) {
        articleGrid.innerHTML = `
            <div class="empty-state">
                <h3>No articles found</h3>
                <p>Try another keyword or choose a different category.</p>
                <button type="button" class="category-btn active"
                    id="resetSearch">
                    Show All Articles
                </button>
            </div>
        `;

        document.getElementById("resetSearch").addEventListener("click", () => {
            articleSearch.value = "";
            activeCategory = "all";
            renderCategories();
            renderArticles();
        });

        return;
    }

    filteredArticles.forEach(article => {
        const card = document.createElement("article");
        card.className = "article-card";

        const imageURL = safeImageURL(article.cover_image_url);

        const image = imageURL
            ? `<img src="${escapeHTML(imageURL)}"
                alt="${escapeHTML(article.title)}"
                loading="lazy">`
            : "";

        const slug = encodeURIComponent(article.slug || "");

        card.innerHTML = `
            ${image}
            <div class="article-card-content">
                <span class="article-category">
                    ${escapeHTML(article.category || "General")}
                </span>

                <h3>${escapeHTML(article.title)}</h3>

                <p>
                    ${escapeHTML(article.excerpt || "Read this article for more.")}
                </p>

                <div class="article-date">
                    ${article.published_at
                        ? escapeHTML(formatDate(article.published_at))
                        : ""}
                </div>

                <a class="read-button"
                    href="?article=${slug}">
                    Read Article →
                </a>
            </div>
        `;

        articleGrid.appendChild(card);
    });
}

async function loadArticles() {
    loadingMessage.textContent = "Loading articles...";

    if (!supabaseClient) {
        loadingMessage.textContent =
            "The database connection could not be initialized. Please try again later.";
        return;
    }

    const { data, error } = await supabaseClient
        .from("articles")
        .select("id,title,slug,excerpt,content,category,cover_image_url,published_at")
        .eq("status", "published")
        .order("published_at", { ascending: false });

    if (error) {
        loadingMessage.textContent =
            "Unable to load articles. Please try again later.";
        console.error("Article loading error:", error);
        return;
    }

    allArticles = data || [];

    loadingMessage.textContent = "";

    if (!allArticles.length) {
        loadingMessage.textContent =
            "No articles have been published yet. Check back soon!";
        return;
    }

    renderCategories();
    renderArticles();

    articleSearch.addEventListener("input", renderArticles);

    categoryFilters.addEventListener("click", event => {
        const button = event.target.closest("[data-category]");

        if (!button) return;

        activeCategory = button.dataset.category;

        renderCategories();
        renderArticles();
    });
}

async function loadSingleArticle(slug) {
    articleListing.classList.add("hidden");
    singleArticle.classList.remove("hidden");

    articleDetails.textContent = "Loading article...";

    if (!supabaseClient) {
        articleDetails.textContent = "Database connection unavailable.";
        return;
    }

    const { data, error } = await supabaseClient
        .from("articles")
        .select("title,excerpt,content,category,cover_image_url,published_at")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();

    if (error || !data) {
        articleDetails.textContent =
            "Article not found or no longer available.";
        console.error("Single article error:", error);
        return;
    }

    const imageURL = safeImageURL(data.cover_image_url);

    const image = imageURL
        ? `<img src="${escapeHTML(imageURL)}"
            alt="${escapeHTML(data.title)}">`
        : "";

    articleDetails.innerHTML = `
        <span class="article-category">
            ${escapeHTML(data.category || "General")}
        </span>

        <h1>${escapeHTML(data.title)}</h1>

        <p class="article-date">
            ${data.published_at
                ? escapeHTML(formatDate(data.published_at))
                : ""}
        </p>

        ${image}

      
<div class="article-body">${escapeHTML(data.content)}</div>

        <div class="share-section light-section">
            <h2>Share This Article</h2>
            <p>If this article speaks to you, share it with someone else.</p>

            <div class="share-buttons"
                 data-share-title="${escapeHTML(data.title)}"
                 data-share-text="Read ${escapeHTML(data.title)} on A Youth's Thoughts by Muhindo Allan.">

                <button type="button" data-share="whatsapp">WhatsApp</button>
                <button type="button" data-share="facebook">Facebook</button>
                <button type="button" data-share="linkedin">LinkedIn</button>
                <button type="button" data-share="x">X</button>
                <button type="button" data-share="copy">Copy Link</button>
            </div>

            <p class="share-message" aria-live="polite"></p>
        </div>
    `;

    document.title = data.title + " | A Youth's Thoughts";

const seoDescription = (data.excerpt || data.content || "")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

function setMeta(name, content, isProperty = false) {
    const attribute = isProperty ? "property" : "name";
    let element = document.querySelector(
        `meta[${attribute}="${name}"]`
    );

    if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, name);
        document.head.appendChild(element);
    }

    element.setAttribute("content", content);
}

setMeta("description", seoDescription);
setMeta("og:type", "article", true);
setMeta("og:title", data.title + " | A Youth's Thoughts", true);
setMeta("og:description", seoDescription, true);
setMeta("og:image", imageURL, true);
setMeta("twitter:card", "summary_large_image");
setMeta("twitter:title", data.title + " | A Youth's Thoughts");
setMeta("twitter:description", seoDescription);
setMeta("twitter:image", imageURL);

let canonical = document.querySelector('link[rel="canonical"]');

if (!canonical) {
    canonical = document.createElement("link");
    canonical.rel = "canonical";
    document.head.appendChild(canonical);
}

canonical.href = window.location.origin +
    window.location.pathname +
    "?article=" + encodeURIComponent(slug);
}

async function initializeBlog() {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("article");

    if (slug) {
        await loadSingleArticle(slug);
    } else {
        await loadArticles();
    }
}

initializeBlog();
