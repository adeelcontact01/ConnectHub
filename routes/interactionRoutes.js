const express = require("express");
const Post = require("../models/Post");
const Notification = require("../models/Notification");

const router = express.Router();

// Like or Unlike a Post
router.post("/:id/like", async (req, res) => {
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

        const alreadyLiked = post.likes.some(
            id => id.equals(req.session.userId)
        );

        if (alreadyLiked) {
            post.likes.pull(req.session.userId);
        } else {
            post.likes.addToSet(req.session.userId);

            // Create Like Notification (not for own post)
            if (!post.user.equals(req.session.userId)) {
                await Notification.create({
                    recipient: post.user,
                    sender: req.session.userId,
                    type: "like",
                    post: post._id
                });
            }
        }

        await post.save();

        res.json({
            message: alreadyLiked ? "Like removed" : "Post liked",
            likes: post.likes.length
        });

    } catch (error) {
        console.log("Like error:", error);
        res.status(500).json({
            message: "Like action failed"
        });
    }
});

// Add a Comment
router.post("/:id/comment", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const { text } = req.body;

        if (!text || !text.trim()) {
            return res.status(400).json({
                message: "Comment cannot be empty"
            });
        }

        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        post.comments.push({
            user: req.session.userId,
            text: text.trim()
        });

        await post.save();

        // Create Comment Notification (not for own post)
        if (!post.user.equals(req.session.userId)) {
            await Notification.create({
                recipient: post.user,
                sender: req.session.userId,
                type: "comment",
                post: post._id
            });
        }

        res.json({
            message: "Comment added successfully"
        });

    } catch (error) {
        console.log("Comment error:", error);

        res.status(500).json({
            message: "Comment failed"
        });
    }
});

module.exports = router;