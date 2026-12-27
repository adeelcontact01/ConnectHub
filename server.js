const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const session = require("express-session");

dotenv.config();

const app = express();


app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
    session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false
    })
);

app.use(express.static("public"));

app.use("/uploads", express.static("uploads"));

const authRoutes = require("./routes/authRoutes");

app.use("/api/auth", authRoutes);

app.get("/api/auth/me", async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.json({ loggedIn: false });
        }

        const User = require("./models/User");
        const user = await User.findById(req.session.userId)
            .select("name username email bio profilePicture");

        if (!user) {
            return res.json({ loggedIn: false });
        }

        res.json({
            loggedIn: true,
            user
        });
    } catch (error) {
        res.status(500).json({ message: "Unable to check login" });
    }
});

app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
        res.json({ message: "Logged out successfully" });
    });
});

const postRoutes = require("./routes/postRoutes");
console.log("POST ROUTES IMPORT SUCCESSFUL");


app.use("/api/posts", postRoutes);

console.log("POST ROUTES MOUNTED AT /api/posts");

const userRoutes = require("./routes/userRoutes");

app.use("/api/users", userRoutes);

app.get("/test-profile", (req, res) => {
    res.send("Profile test route working!");
});

console.log("USER ROUTES MOUNTED AT /api/users");

const interactionRoutes = require("./routes/interactionRoutes");

app.use("/api/interactions", interactionRoutes);

const notificationRoutes = require("./routes/notificationRoutes");
app.use("/api/notifications", notificationRoutes);

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Connected Successfully!"))
    .catch((error) => console.log("MongoDB Connection Error:", error));

const PORT = process.env.PORT || 3000;

// 404 middleware

app.listen(PORT, () => {
    console.log(`ConnectHub Server running at http://localhost:${PORT}`);
});
