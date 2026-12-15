const supabaseClient = window.supabaseClient;

const articleGrid = document.getElementById("articleGrid");
const loadingMessage = document.getElementById("loadingMessage");
const articleListing = document.getElementById("articleListing");
const singleArticle = document.getElementById("singleArticle");
const articleDetails = document.getElementById("articleDetails");

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatDate(date) {
    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

async function loadArticles() {
    loadingMessage.textContent = "Loading articles...";

    const { data, error } = await supabaseClient
        .from("articles")
        .select("id,title,slug,excerpt,category,cover_image_url,published_at")
        .eq("status", "published")
        .order("published_at", { ascending: false });

    if (error) {
        loadingMessage.textContent = "Unable to load articles. Please try again later.";
        console.error(error);
        return;
    }

    loadingMessage.textContent = "";

    if (!data.length) {
        loadingMessage.textContent = "No articles have been published yet. Check back soon!";
        return;
    }

    articleGrid.replaceChildren();

    data.forEach(article => {
        const card = document.createElement("article");
        card.className = "article-card";

        const image = article.cover_image_url
            ? `<img src="${escapeHTML(article.cover_image_url)}" alt="${escapeHTML(article.title)}">`
            : "";

        card.innerHTML = `
            ${image}
            <div class="article-card-content">
                <small>${escapeHTML(article.category || "General")}</small>
                <h2>${escapeHTML(article.title)}</h2>
                <p>${escapeHTML(article.excerpt || "Read this article for more.")}</p>
                <small>${article.published_at ? formatDate(article.published_at) : ""}</small>
                <br><br>
                <a href="?article=${encodeURIComponent(article.slug)}">Read Article</a>
            </div>
        `;

        articleGrid.appendChild(card);
    });
}

async function loadSingleArticle(slug) {
    articleListing.classList.add("hidden");
    singleArticle.classList.remove("hidden");

    articleDetails.textContent = "Loading article...";

    const { data, error } = await supabaseClient
        .from("articles")
        .select("title,content,category,cover_image_url,published_at")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();

    if (error || !data) {
        articleDetails.textContent = "Article not found or no longer available.";
        return;
    }

    const image = data.cover_image_url
        ? `<img src="${escapeHTML(data.cover_image_url)}" alt="${escapeHTML(data.title)}">`
        : "";

    articleDetails.innerHTML = `
        <small>${escapeHTML(data.category || "General")}</small>
        <h1>${escapeHTML(data.title)}</h1>
        <p class="article-date">
            ${data.published_at ? formatDate(data.published_at) : ""}
        </p>
        ${image}
        <div>${escapeHTML(data.content).replace(/\n/g, "<br>")}</div>
    `;

    document.title = data.title + " | A Youth's Thoughts";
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