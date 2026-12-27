async function loadPublicProfile() {
    const profileContainer = document.getElementById("publicProfile");

    const params = new URLSearchParams(window.location.search);
    const userId = params.get("id");

    if (!userId) {
        profileContainer.textContent = "Profile ID missing.";
        return;
    }

    try {
        const response = await fetch("/api/users/profile/" + encodeURIComponent(userId));
        const user = await response.json();

        if (!response.ok) {
            profileContainer.textContent = user.message || "User not found";
            return;
        }

        const image = document.createElement("img");
        image.src = user.profilePicture || "https://placehold.co/120x120?text=Profile";
        image.alt = "Profile Picture";
        image.className = "profile-picture";

        const name = document.createElement("h2");
        name.textContent = user.name;

        const username = document.createElement("p");
        username.textContent = "@" + user.username;

        const bio = document.createElement("p");
        bio.textContent = user.bio || "No bio added yet.";

        const stats = document.createElement("div");
        stats.className = "profile-stats";

        const followers = document.createElement("p");
        followers.textContent = user.followers.length + " Followers";

        const following = document.createElement("p");
        following.textContent = user.following.length + " Following";

        const card = document.createElement("div");
        card.className = "profile-card";

        card.append(image, name, username, bio, stats);
        stats.append(followers, following);

        profileContainer.replaceChildren(card);

    } catch (error) {
        console.error("Public profile error:", error);
        profileContainer.textContent = "Unable to load profile.";
    }
}

loadPublicProfile();