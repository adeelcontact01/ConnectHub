const express = require("express");
const Notification = require("../models/Notification");

const router = express.Router();

// Get My Notifications
router.get("/", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const notifications = await Notification.find({
            recipient: req.session.userId
        })
            .populate("sender", "name username")
            .populate("post", "content")
            .sort({ createdAt: -1 });

        res.json(notifications);

    } catch (error) {
        res.status(500).json({
            message: "Unable to load notifications"
        });
    }
});

// Mark All Notifications as Read
router.put("/read", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        await Notification.updateMany(
            { recipient: req.session.userId, isRead: false },
            { $set: { isRead: true } }
        );

        res.json({
            message: "Notifications marked as read"
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to update notifications"
        });
    }
});

module.exports = router;