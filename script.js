// A Youth's Thoughts - Website Sharing System

document.addEventListener("click", async function (event) {

    const button = event.target.closest("[data-share]");

    if (!button) return;

    const container = button.closest(".share-buttons");

    if (!container) return;

    const shareType = button.dataset.share;

    const params = new URLSearchParams(window.location.search);
const articleSlug = params.get("article");

const pageURL = articleSlug
    ? `https://ayouths-thoughts-previews.muhindoallannito.workers.dev/article/${encodeURIComponent(articleSlug)}`
    : window.location.href.split("#")[0];

    const title = container.dataset.shareTitle ||
        document.title;

    const description = container.dataset.shareText ||
        "Explore A Youth's Thoughts.";

   const message = container.parentElement.querySelector(".share-message") ||
    document.getElementById("share-message");

    const encodedURL = encodeURIComponent(pageURL);
    const encodedText = encodeURIComponent(description);

    if (shareType === "whatsapp") {
        window.open(
            `https://wa.me/?text=${encodeURIComponent(title + " " + description + " " + pageURL)}`,
            "_blank",
            "noopener,noreferrer"
        );
    }

    if (shareType === "facebook") {
        window.open(
            `https://www.facebook.com/sharer/sharer.php?u=${encodedURL}`,
            "_blank",
            "noopener,noreferrer"
        );
    }

    if (shareType === "x") {
        window.open(
            `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedURL}`,
            "_blank",
            "noopener,noreferrer"
        );
    }

    if (shareType === "linkedin") {
    window.open(
        `https://www.linkedin.com/sharing/share-offsite/?url=${encodedURL}`,
        "_blank",
        "noopener,noreferrer"
    );
}
    if (shareType === "copy") {
        try {
            await navigator.clipboard.writeText(pageURL);

            if (message) {
                message.textContent = "Link copied successfully!";
            }
        } catch (error) {
            if (message) {
                message.textContent =
                    "Unable to copy automatically. Please copy the page address.";
            }
        }
    }

});