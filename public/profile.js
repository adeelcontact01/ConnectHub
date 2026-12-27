async function loadProfile() {
    const profileDetails = document.getElementById("profileDetails");

    try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();

        if (!data.loggedIn) {
            window.location.href = "login.html";
            return;
        }

        const user = data.user;

        document.getElementById("editName").value = user.name;
        document.getElementById("editUsername").value = user.username;
        document.getElementById("editBio").value = user.bio || "";

        showProfile(user);

    } catch (error) {
        profileDetails.textContent = "Unable to load profile.";
        console.error(error);
    }
}

function showProfile(user) {
    const profileDetails = document.getElementById("profileDetails");

    const card = document.createElement("div");
    card.className = "post-card";

    // Profile Picture
    const picture = document.createElement("img");
    picture.src = user.profilePicture || "https://placehold.co/150x150?text=Profile";
    picture.alt = "Profile Picture";
    picture.style.width = "150px";
    picture.style.height = "150px";
    picture.style.borderRadius = "50%";
    picture.style.objectFit = "cover";

    const name = document.createElement("h3");
    name.textContent = user.name;

    const username = document.createElement("p");
    username.textContent = "Username: @" + user.username;

    const email = document.createElement("p");
    email.textContent = "Email: " + user.email;

    const bio = document.createElement("p");
    bio.textContent = "Bio: " + (user.bio || "No bio added yet.");

    card.append(picture, name, username, email, bio);

    profileDetails.innerHTML = "";
    profileDetails.appendChild(card);

    // Update upload preview
    const preview = document.getElementById("profilePicturePreview");

    if (preview) {
        preview.src = user.profilePicture ||
            "https://placehold.co/150x150?text=Profile";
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

loadProfile();

// Load Followers and Following
async function loadFollowStats() {
    try {
        const response = await fetch("/api/users/profile/stats");
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        document.getElementById("followersCount").textContent =
            data.followers.length;

        document.getElementById("followingCount").textContent =
            data.following.length;

        document.getElementById("followersList").innerHTML =
            data.followers.length
                ? data.followers.map(user =>
                    `<p>${user.name} (@${user.username})</p>`
                  ).join("")
                : "<p>No followers yet.</p>";

        document.getElementById("followingList").innerHTML =
            data.following.length
                ? data.following.map(user =>
                    `<p>${user.name} (@${user.username})</p>`
                  ).join("")
                : "<p>Not following anyone yet.</p>";

    } catch (error) {
        console.error("Follow stats error:", error);
    }
}

loadFollowStats();

// Profile Picture Preview
const profilePictureInput = document.getElementById("profilePictureInput");
const profilePicturePreview = document.getElementById("profilePicturePreview");
const profilePictureForm = document.getElementById("profilePictureForm");

if (profilePictureInput) {
    profilePictureInput.addEventListener("change", function () {
        const file = this.files[0];

        if (file) {
            profilePicturePreview.src = URL.createObjectURL(file);
        }
    });
}

// Upload Profile Picture
if (profilePictureForm) {
    profilePictureForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const file = profilePictureInput.files[0];
        const pictureMessage = document.getElementById("pictureMessage");

        if (!file) {
            pictureMessage.textContent = "Please select an image.";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            pictureMessage.textContent = "Image must be smaller than 2 MB.";
            return;
        }

        const formData = new FormData();
        formData.append("profilePicture", file);

        try {
            const response = await fetch("/api/users/profile/upload-picture", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                pictureMessage.textContent = data.message;
                return;
            }

            profilePicturePreview.src = data.user.profilePicture +
                "?t=" + Date.now();

            pictureMessage.textContent =
                "Profile picture uploaded successfully!";

            profilePictureForm.reset();

        } catch (error) {
            console.error("Picture upload error:", error);
            pictureMessage.textContent = "Unable to upload picture.";
        }
    });
}