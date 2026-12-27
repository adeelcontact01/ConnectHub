async function loadTrendingPosts() {
    const container = document.getElementById("trendingPosts");

    try {
        const response = await fetch("/api/posts/trending");
        const posts = await response.json();

        if (!response.ok) {
            throw new Error("Unable to load trending posts");
        }

        if (!posts || posts.length === 0) {
            container.innerHTML =
                '<p class="trending-empty">No trending posts available yet.</p>';
            return;
        }

        const escapeHTML = (value) => String(value ?? "").replace(
            /[&<>"']/g,
            character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[character]
        );

        container.innerHTML = posts.map((post, index) => `
            <article class="trending-post-card">

                <span class="trending-rank">
                    🔥 Trending #${index + 1}
                </span>

                <div class="post-user-info">
                    <img
                        src="${escapeHTML(post.user?.profilePicture || 'https://placehold.co/100x100?text=Profile')}"
                        alt="Profile Picture"
                        class="user-avatar">

                    <div>
                        <h3>${escapeHTML(post.user?.name || "User")}</h3>
                        <small>@${escapeHTML(post.user?.username || "user")}</small>
                    </div>
                </div>

                <p class="trending-post-content">
                    ${escapeHTML(post.content || "")}
                </p>

                ${post.image ? `
                    <img
                        src="${escapeHTML(post.image)}"
                        alt="Post Image"
                        class="post-image">
                ` : ""}

                <div class="trending-post-stats">
                    <span>❤️ ${post.likes?.length || 0} Likes</span>
                    <span>💬 ${post.comments?.length || 0} Comments</span>
                </div>

            </article>
        `).join("");

    } catch (error) {
        console.error("Trending posts error:", error);
        container.textContent = "Unable to load trending posts.";
    }
}

loadTrendingPosts();