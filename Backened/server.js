const path = require("path");
const express = require("express");
const app = express();

// Existing middlewares
app.use(express.json());

// Serve frontend from "public" folder
app.use(express.static(path.join(__dirname, "public")));

// Default route (agar koi unknown route ho)
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
