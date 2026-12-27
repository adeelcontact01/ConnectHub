// Load Notifications
async function loadNotifications() {
    const container = document.getElementById("notificationsList");

    try {
        const response = await fetch("/api/notifications");
        const notifications = await response.json();

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load notifications");
        }

        if (!notifications || notifications.length === 0) {
            container.innerHTML = `
                <div class="notification-empty">
                    <h2>🔔</h2>
                    <p>No notifications yet.</p>
                    <small>Your activity updates will appear here.</small>
                </div>
            `;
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

        container.innerHTML = notifications.map(notification => {

            let message = "sent you a notification.";
            let icon = "🔔";

            if (notification.type === "follow") {
                message = "started following you.";
                icon = "👥";
            } else if (notification.type === "like") {
                message = "liked your post.";
                icon = "❤️";
            } else if (notification.type === "comment") {
                message = "commented on your post.";
                icon = "💬";
            }

            const senderName = escapeHTML(
                notification.sender?.name || "Someone"
            );

            const date = new Date(notification.createdAt);
            const formattedDate = isNaN(date.getTime())
                ? ""
                : date.toLocaleString();

            return `
                <div class="notification-card ${notification.isRead ? "" : "unread"}">

                    <div class="notification-icon">
                        ${icon}
                    </div>

                    <div class="notification-content">
                        <p>
                            <strong>${senderName}</strong>
                            ${message}
                        </p>

                        <small>${escapeHTML(formattedDate)}</small>
                    </div>

                    ${notification.isRead ? "" : `
                        <span class="notification-unread-dot"></span>
                    `}

                </div>
            `;
        }).join("");

    } catch (error) {
        console.error("Notification error:", error);
        container.innerHTML = `
            <p class="notification-empty">
                Unable to load notifications.
            </p>
        `;
    }
}

// Mark All as Read
document.getElementById("markReadBtn").addEventListener("click", async () => {
    try {
        const response = await fetch("/api/notifications/read", {
            method: "PUT"
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message);
            return;
        }

        loadNotifications();

    } catch (error) {
        alert("Unable to update notifications.");
    }
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", async (e) => {
    e.preventDefault();

    await fetch("/api/auth/logout", {
        method: "POST"
    });

    window.location.href = "login.html";
});

loadNotifications();