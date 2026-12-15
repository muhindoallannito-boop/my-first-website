const supabaseClient = window.supabaseClient;

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const articleForm = document.getElementById("articleForm");
const articleMessage = document.getElementById("articleMessage");

const logoutButton = document.getElementById("logoutButton");
const draftButton = document.getElementById("draftButton");
const cancelEditButton = document.getElementById("cancelEditButton");

let editingArticleId = null;
let currentImageUrl = null;

function showMessage(element, message, isError = false) {
    element.textContent = message;
    element.style.color = isError ? "#b00020" : "#176b3b";
}

function slugify(text) {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function showDashboard() {
    loginSection.hidden = true;
    dashboardSection.hidden = false;
    loadArticles();
}

function showLogin() {
    dashboardSection.hidden = true;
    loginSection.hidden = false;
}

async function checkSession() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        showMessage(loginMessage, error.message, true);
        return;
    }

    if (data.session) {
        showDashboard();
    } else {
        showLogin();
    }
}

// LOGIN
loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    showMessage(loginMessage, "Signing in...");

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const { error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        showMessage(loginMessage, error.message, true);
        return;
    }

    loginForm.reset();
    showDashboard();
});

// LOGOUT
logoutButton.addEventListener("click", async function() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert(error.message);
        return;
    }

    showLogin();
});

// LOAD ARTICLES
async function loadArticles() {
    const list = document.getElementById("articleList");

    list.textContent = "Loading articles...";

    const { data, error } = await supabaseClient
        .from("articles")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        list.textContent = "Could not load articles: " + error.message;
        return;
    }

    document.getElementById("totalArticles").textContent = data.length;

    document.getElementById("publishedArticles").textContent =
        data.filter(article => article.status === "published").length;

    document.getElementById("draftArticles").textContent =
        data.filter(article => article.status === "draft").length;

    list.replaceChildren();

    if (data.length === 0) {
        list.textContent = "You have not written any articles yet.";
        return;
    }

    data.forEach(article => {
        const item = document.createElement("div");
        item.className = "article-item";

        const title = document.createElement("h3");
        title.textContent = article.title;

        const details = document.createElement("small");
        details.textContent =
            article.category + " | " + article.status;

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editArticle(article));

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.style.background = "#a52a2a";
        deleteButton.addEventListener("click", () => deleteArticle(article.id));

        item.append(title, details, document.createElement("br"), editButton, deleteButton);
        list.appendChild(item);
    });
}

// UPLOAD COVER IMAGE
async function uploadCoverImage(file) {
    if (!file) {
        return currentImageUrl;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
        throw new Error("Please choose a JPG, PNG or WebP image.");
    }

    if (file.size > 5 * 1024 * 1024) {
        throw new Error("Image must not exceed 5 MB.");
    }

    const extension = file.name.split(".").pop().toLowerCase();
    const fileName = crypto.randomUUID() + "." + extension;
    const filePath = fileName;

    const { error } = await supabaseClient.storage
        .from("articles-images")
        .upload(filePath, file, {
            contentType: file.type,
            upsert: false
        });

    if (error) {
        throw error;
    }

    const { data } = supabaseClient.storage
        .from("articles-images")
        .getPublicUrl(filePath);

    return data.publicUrl;
}

// SAVE ARTICLE
async function saveArticle(status) {
    const title = document.getElementById("articleTitle").value.trim();
    const excerpt = document.getElementById("articleExcerpt").value.trim();
    const category = document.getElementById("articleCategory").value.trim() || "General";
    const content = document.getElementById("articleContent").value.trim();
    const file = document.getElementById("coverImage").files[0];

    if (!title || !content) {
        showMessage(articleMessage, "Please enter an article title and content.", true);
        return;
    }

    if (!/^[a-zA-Z0-9 _-]+$/.test(category)) {
        showMessage(articleMessage, "Category can contain letters, numbers, spaces and hyphens.", true);
        return;
    }

    showMessage(articleMessage, "Saving article...");

    try {
        const imageUrl = await uploadCoverImage(file);

        const now = new Date().toISOString();

        const articleData = {
            title,
            slug: slugify(title),
            excerpt,
            content,
            category,
            cover_image_url: imageUrl,
            status,
            updated_at: now,
            published_at: status === "published" ? now : null
        };

        let result;

        if (editingArticleId) {
            result = await supabaseClient
                .from("articles")
                .update(articleData)
                .eq("id", editingArticleId);
        } else {
            result = await supabaseClient
                .from("articles")
                .insert([articleData]);
        }

        if (result.error) {
            throw result.error;
        }

        showMessage(
            articleMessage,
            status === "published"
                ? "Article published successfully!"
                : "Draft saved successfully!"
        );

        resetArticleForm();
        loadArticles();

    } catch (error) {
        showMessage(articleMessage, error.message, true);
    }
}

articleForm.addEventListener("submit", function(event) {
    event.preventDefault();
    saveArticle("published");
});

draftButton.addEventListener("click", function() {
    saveArticle("draft");
});

// EDIT ARTICLE
function editArticle(article) {
    editingArticleId = article.id;
    currentImageUrl = article.cover_image_url;

    document.getElementById("articleTitle").value = article.title;
    document.getElementById("articleExcerpt").value = article.excerpt || "";
    document.getElementById("articleCategory").value = article.category || "General";
    document.getElementById("articleContent").value = article.content;

    document.getElementById("formHeading").textContent = "Edit Article";
    cancelEditButton.hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// RESET FORM
function resetArticleForm() {
    articleForm.reset();

    editingArticleId = null;
    currentImageUrl = null;

    document.getElementById("articleCategory").value = "General";
    document.getElementById("formHeading").textContent = "Write a New Article";

    cancelEditButton.hidden = true;
}

cancelEditButton.addEventListener("click", resetArticleForm);

// DELETE ARTICLE
async function deleteArticle(id) {
    if (!confirm("Are you sure you want to delete this article?")) {
        return;
    }

    const { error } = await supabaseClient
        .from("articles")
        .delete()
        .eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    loadArticles();
}

// INITIALIZE
checkSession();

supabaseClient.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
        showLogin();
    }
});