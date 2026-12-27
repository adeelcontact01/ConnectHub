const express = require("express");
const User = require("../models/User");
const Notification = require("../models/Notification");
const multer = require("multer");
const path = require("path");
console.log("USER ROUTES FILE LOADED");

const router = express.Router();

// Profile Picture Upload Configuration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "uploads/");
    },
    filename: function (req, file, cb) {
        cb(null, "profile-" + Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 2 * 1024 * 1024
    },
    fileFilter: function (req, file, cb) {
        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Only image files are allowed"));
        }
    }
});

// Upload Profile Picture
router.post(
    "/profile/upload-picture",
    (req, res, next) => {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }
        next();
    },
    upload.single("profilePicture"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    message: "Please select an image"
                });
            }

            const imagePath = "/uploads/" + req.file.filename;

            const user = await User.findByIdAndUpdate(
                req.session.userId,
                { profilePicture: imagePath },
                { new: true }
            ).select("name username profilePicture");

            if (!user) {
                return res.status(404).json({
                    message: "User not found"
                });
            }

            res.json({
                message: "Profile picture uploaded successfully",
                user
            });

        } catch (error) {
            console.log("Profile picture error:", error);

            res.status(500).json({
                message: "Profile picture upload failed"
            });
        }
    }
);

// Edit User Profile
router.put("/profile/edit", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const { name, username, bio } = req.body;

        if (!name || !username) {
            return res.status(400).json({
                message: "Name and username are required"
            });
        }

        const existingUser = await User.findOne({
            username: username.trim(),
            _id: { $ne: req.session.userId }
        });

        if (existingUser) {
            return res.status(400).json({
                message: "Username already exists"
            });
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.session.userId,
            {
                name: name.trim(),
                username: username.trim(),
                bio: bio ? bio.trim() : ""
            },
            {
                new: true,
                runValidators: true
            }
        ).select("name username email bio profilePicture");

        if (!updatedUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({
            message: "Profile updated successfully",
            user: updatedUser
        });

    } catch (error) {
        res.status(500).json({
            message: "Profile update failed"
        });
    }
});

// Search Users
router.get("/search", async (req, res) => {
    try {
        const query = (req.query.q || "").trim();

        if (!query) {
            return res.json([]);
        }

        const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const users = await User.find({
            $or: [
                { name: { $regex: safeQuery, $options: "i" } },
                { username: { $regex: safeQuery, $options: "i" } }
            ]
        }).select("name username bio followers");

        res.json(users);

    } catch (error) {
        res.status(500).json({
            message: "User search failed"
        });
    }
});

// Get All Users
router.get("/", async (req, res) => {
    try {
        const users = await User.find()
            .select("name username bio followers profilePicture")

        res.json(users);

    } catch (error) {
        res.status(500).json({
            message: "Unable to load users"
        });
    }
});

// Get Followers and Following
router.get("/profile/stats", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const user = await User.findById(req.session.userId)
            .populate("followers", "name username")
            .populate("following", "name username");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({
            followers: user.followers,
            following: user.following
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to load follow stats"
        });
    }
});

// Follow or Unfollow a User
router.post("/:id/follow", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const currentUser = await User.findById(req.session.userId);
        const targetUser = await User.findById(req.params.id);

        if (!currentUser || !targetUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (currentUser._id.equals(targetUser._id)) {
            return res.status(400).json({
                message: "You cannot follow yourself"
            });
        }

        const alreadyFollowing = currentUser.following.some(
            id => id.equals(targetUser._id)
        );

        if (alreadyFollowing) {
            await User.findByIdAndUpdate(currentUser._id, {
                $pull: { following: targetUser._id }
            });

            await User.findByIdAndUpdate(targetUser._id, {
                $pull: { followers: currentUser._id }
            });

            return res.json({
                message: "User unfollowed successfully"
            });
        }

        await User.findByIdAndUpdate(currentUser._id, {
            $addToSet: { following: targetUser._id }
        });

        await User.findByIdAndUpdate(targetUser._id, {
            $addToSet: { followers: currentUser._id }
        });

        // Create Follow Notification
        await Notification.create({
            recipient: targetUser._id,
            sender: currentUser._id,
            type: "follow"
        });

        res.json({
            message: "User followed successfully"
        });

    } catch (error) {
        console.log("Follow error:", error);

        res.status(500).json({
            message: "Follow action failed"
        });
    }
});

// Get Public User Profile
console.log("PUBLIC PROFILE ROUTE REGISTERED");
router.get("/profile/:id", async (req, res) => {
    console.log("PUBLIC PROFILE REQUEST RECEIVED:", req.params.id);
    try {
        const user = await User.findById(req.params.id)
    .select("name username bio profilePicture followers following");


        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json(user);

    } catch (error) {
        console.error("Public profile error:", error);
        res.status(500).json({
            message: "Unable to load user profile"
        });
    }
});

module.exports = router;