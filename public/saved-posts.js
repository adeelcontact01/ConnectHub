// Escape HTML safely
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Load Saved Posts
async function loadSavedPosts() {
    const savedPostsContainer = document.getElementById("savedPosts");

    try {
        const response = await fetch("/api/posts/saved");
        const posts = await response.json();

        if (!response.ok) {
            if (response.status === 401) {
                window.location.href = "login.html";
                return;
            }

            throw new Error("Unable to load saved posts");
        }

        if (!posts || posts.length === 0) {
            savedPostsContainer.innerHTML = `
                <div class="saved-empty">
                    <h2>🔖</h2>
                    <p>You have not saved any posts yet.</p>
                    <small>Posts you bookmark will appear here.</small>
                </div>
            `;
            return;
        }

        savedPostsContainer.innerHTML = posts.map(post => `
            <article class="post-card">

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

                <p>${escapeHTML(post.content || "")}</p>

                ${post.image ? `
                    <img
                        src="${escapeHTML(post.image)}"
                        alt="Post Image"
                        class="post-image">
                ` : ""}

                <small>❤️ ${post.likes?.length || 0} Likes</small>

                <button onclick="removeSavedPost('${escapeHTML(post._id)}')">
                    🔖 Remove from Saved
                </button>

            </article>
        `).join("");

    } catch (error) {
        console.error("Saved posts error:", error);

        savedPostsContainer.innerHTML = `
            <p class="saved-empty">Unable to load saved posts.</p>
        `;
    }
}

// Remove Saved Post
async function removeSavedPost(postId) {
    try {
        const response = await fetch(`/api/posts/${encodeURIComponent(postId)}/save`, {
            method: "POST"
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        loadSavedPosts();

    } catch (error) {
        console.error("Remove saved post error:", error);
        alert("Unable to remove saved post.");
    }
}

// Logout
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", async function(e) {
        e.preventDefault();

        await fetch("/api/auth/logout", {
            method: "POST"
        });

        window.location.href = "login.html";
    });
}

loadSavedPosts();