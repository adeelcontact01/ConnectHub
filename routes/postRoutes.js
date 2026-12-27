const express = require("express");
const Post = require("../models/Post");
const multer = require("multer");
const path = require("path");

const router = express.Router();


// Image Upload Configuration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "uploads/");
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: function (req, file, cb) {
        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Only image files are allowed"));
        }
    }
});

// Create a New Post
router.post("/", upload.single("image"), async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const { content } = req.body;

        if (!content || !content.trim()) {
            return res.status(400).json({
                message: "Post content is required"
            });
        }

        const newPost = new Post({
            user: req.session.userId,
            content: content.trim(),
            image: req.file
                ? `/uploads/${req.file.filename}`
                : ""
        });

        await newPost.save();

        res.status(201).json({
            message: "Post published successfully!",
            post: newPost
        });

    } catch (error) {
        console.error("Create post error:", error);

        res.status(500).json({
            message: "Unable to create post"
        });
    }
});


// Get posts from followed users and own posts
router.get("/", async (req, res) => {
    try {
        const User = require("../models/User");

        let filter = {};

        if (req.session.userId) {
            const currentUser = await User.findById(req.session.userId)
                .select("following");

            if (!currentUser) {
                return res.status(401).json({
                    message: "User not found"
                });
            }

            const allowedUsers = [
                req.session.userId,
                ...currentUser.following
            ];

            filter = {
                user: { $in: allowedUsers }
            };
        }

        const posts = await Post.find(filter)
            .populate("user", "name username profilePicture")
            .populate("comments.user", "name username")
            .sort({ createdAt: -1 });

        let savedPostIds = [];

        if (req.session.userId) {
            const user = await User.findById(req.session.userId)
                .select("savedPosts");

            if (user) {
                savedPostIds = user.savedPosts.map(
                    id => id.toString()
                );
            }
        }

        const updatedPosts = posts.map(post => ({
            ...post.toObject(),
            isSaved: savedPostIds.includes(post._id.toString())
        }));

        res.json(updatedPosts);

    } catch (error) {
        console.error("Load posts error:", error);
        res.status(500).json({
            message: "Unable to load posts"
        });
    }
});


// Edit Own Post
router.put("/:id", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        if (post.user.toString() !== req.session.userId) {
            return res.status(403).json({
                message: "You can only edit your own posts"
            });
        }

        const { content } = req.body;

        if (!content || !content.trim()) {
            return res.status(400).json({
                message: "Post content cannot be empty"
            });
        }

        post.content = content.trim();
        await post.save();

        res.json({
            message: "Post updated successfully",
            post
        });

    } catch (error) {
        console.error("Edit post error:", error);

        res.status(500).json({
            message: "Unable to edit post"
        });
    }
});

// Delete Own Post
router.delete("/:id", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        if (post.user.toString() !== req.session.userId) {
            return res.status(403).json({
                message: "You can only delete your own posts"
            });
        }

        await Post.findByIdAndDelete(req.params.id);

        res.json({
            message: "Post deleted successfully"
        });

    } catch (error) {
        console.error("Delete post error:", error);

        res.status(500).json({
            message: "Unable to delete post"
        });
    }
});

// Save or Unsave Post
router.post("/:id/save", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const User = require("../models/User");

        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        const user = await User.findById(req.session.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const alreadySaved = user.savedPosts.some(
            id => id.toString() === post._id.toString()
        );

        if (alreadySaved) {
            user.savedPosts.pull(post._id);
            await user.save();

            return res.json({
                message: "Post removed from saved posts",
                saved: false
            });
        }

        user.savedPosts.push(post._id);
        await user.save();

        res.json({
            message: "Post saved successfully",
            saved: true
        });

    } catch (error) {
        console.error("Save post error:", error);

        res.status(500).json({
            message: "Unable to save post"
        });
    }
});


// Search Posts
router.get("/search", async (req, res) => {
    try {
        const query = (req.query.q || "").trim();

        if (!query) {
            return res.json([]);
        }

        const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const posts = await Post.find({
            content: {
                $regex: safeQuery,
                $options: "i"
            }
        })
            .populate("user", "name username profilePicture")
            .populate("comments.user", "name username")
            .sort({ createdAt: -1 });

        res.json(posts);

    } catch (error) {
        console.error("Search posts error:", error);

        res.status(500).json({
            message: "Unable to search posts"
        });
    }
});

// Get Trending Posts
router.get("/trending", async (req, res) => {
    try {
        const posts = await Post.find()
            .populate("user", "name username profilePicture")
            .populate("comments.user", "name username")
            .sort({ createdAt: -1 });

        posts.sort((a, b) => {
            return b.likes.length - a.likes.length;
        });

        res.json(posts.slice(0, 20));

    } catch (error) {
        console.error("Trending posts error:", error);

        res.status(500).json({
            message: "Unable to load trending posts"
        });
    }
});

// Get All Saved Posts
router.get("/saved", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const User = require("../models/User");

        const user = await User.findById(req.session.userId)
            .populate({
                path: "savedPosts",
                populate: {
                    path: "user",
                    select: "name username profilePicture"
                }
            });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json(user.savedPosts);

    } catch (error) {
        console.error("Saved posts error:", error);

        res.status(500).json({
            message: "Unable to load saved posts"
        });
    }
});


module.exports = router;