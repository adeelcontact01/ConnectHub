
function displayPosts(posts) {
    const postsContainer = document.getElementById("posts");

    if (!postsContainer) return;

    if (!posts || posts.length === 0) {
        postsContainer.innerHTML = "<p>No posts available yet.</p>";
        return;
    }

    postsContainer.innerHTML = posts.map(post => `
        <div class="post-card" id="post-${post._id}">

            <div class="post-user-info">
                <img
                    src="${post.user?.profilePicture || 'https://placehold.co/100x100?text=Profile'}"
                    alt="Profile Picture"
                    class="user-avatar">

                <div>
                    <h3>${post.user?.name || "User"}</h3>
                    <small>@${post.user?.username || "user"}</small>
                </div>
            </div>

            ${post.user?._id === window.currentUserId ? `
                <button onclick="editPost('${post._id}')">
                    ✏️ Edit Post
                </button>

                <button onclick="deletePost('${post._id}')">
                    🗑️ Delete Post
                </button>
            ` : ""}

            <p>${post.content || ""}</p>

            ${post.image ? `
                <img src="${post.image}"
                     alt="Post Image"
                     class="post-image">
            ` : ""}

            <button class="like-btn"
                onclick="likePost('${post._id}')">
                ❤️ Like
            </button>

            <button class="save-btn"
                onclick="savePost('${post._id}')">
                ${post.isSaved ? "🔖 Saved ✓" : "🔖 Save Post"}
            </button>

            <button class="share-btn"
                onclick="sharePost('${post._id}')">
                🔗 Share Post
            </button>

            <small>${post.likes?.length || 0} Likes</small>

            <div class="comments-section">
                <h4>Comments</h4>

                ${(post.comments || []).map(comment => `
                    <p>
                        <strong>${comment.user?.name || "User"}:</strong>
                        ${comment.text}
                    </p>
                `).join("")}

                <input type="text"
                    id="comment-${post._id}"
                    placeholder="Write a comment...">

                <button onclick="addComment('${post._id}')">
                    Comment
                </button>
            </div>
        </div>
    `).join("");
}


async function checkLoginStatus() {
    const guestLinks = document.getElementById("guestLinks");
    const userLinks = document.getElementById("userLinks");
    const profileName = document.getElementById("profileName");
    const logoutBtn = document.getElementById("logoutBtn");

    try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();

        if (data.loggedIn) {
            guestLinks.style.display = "none";
            userLinks.style.display = "inline";

            const profilePicture = document.getElementById("navProfilePicture");
            const username = document.getElementById("navProfileUsername");

            if (username) {
                username.textContent = data.user.name;
            }

            if (profilePicture) {
                profilePicture.src = data.user.profilePicture ||
                    "https://placehold.co/40x40?text=Profile";
            }

        } else {
            guestLinks.style.display = "inline";
            userLinks.style.display = "none";
        }

    } catch (error) {
        console.log("Login status error:", error);
    }

    if (logoutBtn) {
        logoutBtn.addEventListener("click", async (e) => {
            e.preventDefault();

            await fetch("/api/auth/logout", {
                method: "POST"
            });

            window.location.reload();
        });
    }
}


loadPosts();
checkLoginStatus();

// Create Post
const createPostForm = document.getElementById("createPostForm");

if (createPostForm) {
    createPostForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        const content = document.getElementById("postContent").value;
        const imageFile = document.getElementById("postImage").files[0];
        const postMessage = document.getElementById("postMessage");

        const formData = new FormData();

        formData.append("content", content);

        if (imageFile) {
            formData.append("image", imageFile);
        }

        try {
            const response = await fetch("/api/posts", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                postMessage.textContent = data.message;
                return;
            }

            postMessage.textContent = "Post published successfully!";

            createPostForm.reset();

            loadPosts();

        } catch (error) {
            postMessage.textContent = "Unable to publish post.";
            console.error(error);
        }
    });
}

// Like or Unlike Post
async function likePost(postId) {
    try {
        const response = await fetch(`/api/interactions/${postId}/like`, {
            method: "POST"
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        loadPosts();

    } catch (error) {
        console.error("Like error:", error);
        alert("Unable to like post.");
    }
}

// Save or Unsave Post
async function savePost(postId) {
    try {
        const response = await fetch(`/api/posts/${postId}/save`, {
            method: "POST"
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        await loadPosts();

    } catch (error) {
        console.error("Save post error:", error);
        alert("Unable to save post.");
    }
}

// Share Post
async function sharePost(postId) {
    const postLink = `${window.location.origin}/index.html#post-${postId}`;

    try {
        await navigator.clipboard.writeText(postLink);

        alert("Post link copied successfully!");

    } catch (error) {
        console.error("Share post error:", error);
        alert("Unable to copy post link.");
    }
}

// Add Comment
async function addComment(postId) {
    const commentInput = document.getElementById("comment-" + postId);
    const text = commentInput.value.trim();

    if (!text) {
        alert("Please write a comment first.");
        return;
    }

    try {
        const response = await fetch(`/api/interactions/${postId}/comment`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ text })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        loadPosts();

    } catch (error) {
        console.error("Comment error:", error);
        alert("Unable to add comment.");
    }
}

// Load All Users
async function loadUsers() {
    const usersList = document.getElementById("usersList");

    if (!usersList) return;

    try {
        const response = await fetch("/api/users");
        const users = await response.json();

        if (!response.ok) {
            throw new Error("Unable to load users");
        }

        const currentResponse = await fetch("/api/auth/me");
        const currentData = await currentResponse.json();

        const otherUsers = users.filter(user =>
            user._id !== currentData.user?.id &&
            user._id !== currentData.user?._id
        );

        if (otherUsers.length === 0) {
            usersList.innerHTML = "<p>No users found.</p>";
            return;
        }

        usersList.innerHTML = otherUsers.map(user => `
            <div class="user-card">

                <a href="public-profile.html?id=${user._id}" class="public-profile-link">
                    <img
                        src="${user.profilePicture || 'https://placehold.co/100x100?text=Profile'}"
                        alt="Profile Picture"
                        class="user-avatar">

                    <h3>${user.name}</h3>
                    <p>@${user.username}</p>
                </a>

                <small>${user.followers.length} Followers</small>

                <button onclick="followUser('${user._id}')">
                    Follow
                </button>

            </div>
        `).join("");

    } catch (error) {
        usersList.innerHTML = "<p>Unable to load users.</p>";
        console.error(error);
    }
}

loadUsers();


// Follow or Unfollow User
async function followUser(userId) {
    try {
        const response = await fetch(`/api/users/${userId}/follow`, {
            method: "POST"
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        alert(data.message);

        loadUsers();

    } catch (error) {
        console.error("Follow error:", error);
        alert("Unable to follow user.");
    }
}

// Delete Own Post
async function deletePost(postId) {
    const confirmDelete = confirm("Are you sure you want to delete this post?");

    if (!confirmDelete) {
        return;
    }

    try {
        const response = await fetch(`/api/posts/${postId}`, {
            method: "DELETE"
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        alert("Post deleted successfully!");

        loadPosts();

    } catch (error) {
        console.error("Delete error:", error);
        alert("Unable to delete post.");
    }
}

// Edit Own Post
async function editPost(postId) {
    try {
        const response = await fetch("/api/posts");
        const posts = await response.json();

        const post = posts.find(p => p._id === postId);

        if (!post) {
            alert("Post not found");
            return;
        }

        const newContent = prompt(
            "Edit your post:",
            post.content
        );

        if (newContent === null) {
            return;
        }

        if (!newContent.trim()) {
            alert("Post cannot be empty");
            return;
        }

        const updateResponse = await fetch(`/api/posts/${postId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                content: newContent
            })
        });

        const data = await updateResponse.json();

        if (!updateResponse.ok) {
            alert(data.message);
            return;
        }

        alert("Post updated successfully!");

        await loadPosts();

    } catch (error) {
        console.error("Edit post error:", error);
        alert("Unable to edit post.");
    }
}

// Search Users
const userSearchInput = document.getElementById("userSearchInput");
const searchResults = document.getElementById("searchResults");

if (userSearchInput) {
    userSearchInput.addEventListener("input", async function () {
        const query = this.value.trim();

        if (!query) {
            searchResults.innerHTML = "";
            return;
        }

        try {
            const response = await fetch(
                `/api/users/search?q=${encodeURIComponent(query)}`
            );

            const users = await response.json();

            if (!response.ok) {
                throw new Error("Search failed");
            }

            if (users.length === 0) {
                searchResults.innerHTML = "<p>No users found.</p>";
                return;
            }

            searchResults.innerHTML = users.map(user => `
                <div class="user-card">
                    <h3>${user.name}</h3>
                    <p>@${user.username}</p>
                    <small>${user.followers.length} Followers</small>
                </div>
            `).join("");

        } catch (error) {
            console.error("Search error:", error);
            searchResults.innerHTML = "<p>Search failed.</p>";
        }
    });
}


// Search Posts
console.log("Search button clicked!");

const postSearchBtn = document.getElementById("postSearchBtn");
const postSearchInput = document.getElementById("postSearchInput");

if (postSearchBtn && postSearchInput) {

    async function searchPosts() {
        const query = postSearchInput.value.trim();

        if (!query) {
            alert("Please enter a search keyword.");
            return;
        }

        try {
            const response = await fetch(
                "/api/posts/search?q=" + encodeURIComponent(query)
            );

            const posts = await response.json();
            console.log("Search Results:", posts);

            if (!response.ok) {
                throw new Error("Search failed");
            }
           

            displayPosts(posts);

const postsContainer = document.getElementById("posts");

if (postsContainer) {
    postsContainer.scrollIntoView({
        behavior: "auto",
        block: "center"
    });
}

        } catch (error) {
            console.error("Search error:", error);
            alert("Unable to search posts.");
        }
    }

    postSearchBtn.addEventListener("click", searchPosts);

    postSearchInput.addEventListener("keypress", function(event) {
        if (event.key === "Enter") {
            searchPosts();
        }
    });
}

async function loadPosts() {
    const postsContainer = document.getElementById("posts");
    console.log("Is posts an array?", Array.isArray(posts));

    if (!postsContainer) return;

    try {
        const response = await fetch("/api/posts");
        const posts = await response.json();

        console.log("API response status:", response.status);
console.log("API response data:", posts);
console.log("Data type:", typeof posts);
console.log("Array check:", Array.isArray(posts));

        if (!response.ok) {
            throw new Error("Unable to load posts");
        }

        const currentResponse = await fetch("/api/auth/me");
        const currentData = await currentResponse.json();

        window.currentUserId = currentData.loggedIn
            ? currentData.user._id
            : null;

        displayPosts(posts);
console.log("Search rendered successfully");

console.log(
    "Posts HTML:",
    document.getElementById("posts").innerHTML
);


setTimeout(() => {
    const postsContainer = document.getElementById("posts");

    if (postsContainer) {
        postsContainer.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}, 300);

    } catch (error) {
        console.error(error);
        postsContainer.innerHTML = "<p>Posts could not be loaded.</p>";
    }
}

loadPosts();