// Import dependencies
const express = require("express");
const mongoose = require("mongoose");
require("dotenv").config();
// Initialize Express app
const app = express();
app.use(express.json());
// Connect to MongoDB
// Use an async function to ensure mongoose is connected before
// starting to accept requests. This prevents "buffering timed out"
// errors where Mongoose buffers operations while it connects.
async function startServer() {
	try {
		// Try connecting with retries for more resilience in dev environments
		await connectWithRetry();
		console.log("✅ MongoDB connected successfully");

		// Start the server after a successful MongoDB connection
		const PORT = process.env.PORT || 5000;
		app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
	} catch (err) {
		console.error("❌ Database connection error:", err.message);
		// Exit process if DB connection fails — let process manager restart
		process.exit(1);
	}
}

// Helper: connect with retries and exponential backoff
async function connectWithRetry(maxAttempts = 5, initialDelayMs = 1000) {
	let attempts = 0;
	let delay = initialDelayMs;
	const options = { serverSelectionTimeoutMS: 5000 };

	while (attempts < maxAttempts) {
		try {
			attempts++;
			await mongoose.connect(process.env.MONGO_URI, options);
			return;
		} catch (err) {
			console.error(`❌ DB connect attempt ${attempts} failed: ${err.message}`);
			if (attempts >= maxAttempts) {
				throw err;
			}
			console.log(`⏳ Retrying connection in ${delay}ms...`);
			await new Promise((resolve) => setTimeout(resolve, delay));
			delay *= 2; // exponential backoff
		}
	}
}

// Health check endpoint: shows Mongoose connection state
app.get("/health", (req, res) => {
	const states = { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" };
	const state = mongoose.connection.readyState;
	res.json({ mongodbState: states[state] ?? state });
});
// Define Schemas
const { Schema } = mongoose;
// -----------------------------
// Project Schema
// -----------------------------
const projectSchema = new Schema({
name: String,
description: String,
teams: [{ type: Schema.Types.ObjectId, ref: "Team" }],
tasks: [{ type: Schema.Types.ObjectId, ref: "Task" }]

});
// -----------------------------
// Team Schema
// -----------------------------
const teamSchema = new Schema({
name: String,
members: [String],
project: { type: Schema.Types.ObjectId, ref: "Project" }
});
// -----------------------------
// Task Schema
// -----------------------------
const taskSchema = new Schema({
title: String,
status: { type: String, enum: ["Pending", "In Progress",
"Completed"], default: "Pending" },
assignedTeam: { type: Schema.Types.ObjectId, ref: "Team" },
project: { type: Schema.Types.ObjectId, ref: "Project" }
});
// Create Models
const Project = mongoose.model("Project", projectSchema);
const Team = mongoose.model("Team", teamSchema);
const Task = mongoose.model("Task", taskSchema);
// -----------------------------
// ROUTES
// -----------------------------
// Create a Project
app.post("/projects", async (req, res) => {
try {
const { name, description } = req.body;
const project = await Project.create({ name, description });
res.json(project);
} catch (err) {
res.status(500).json({ error: err.message });
}
});

// Create a Team
app.post("/teams", async (req, res) => {
try {
const { name, members, projectId } = req.body;
const team = await Team.create({ name, members, project:
projectId });
// Update Project’s teams array
await Project.findByIdAndUpdate(projectId, { $push: { teams:
team._id } });
res.json(team);
} catch (err) {
res.status(500).json({ error: err.message });
}
});
// Create a Task
app.post("/tasks", async (req, res) => {
try {
const { title, status, assignedTeam, projectId } = req.body;
const task = await Task.create({ title, status, assignedTeam,
project: projectId });
// Update Project’s tasks array
await Project.findByIdAndUpdate(projectId, { $push: { tasks:
task._id } });
res.json(task);
} catch (err) {
res.status(500).json({ error: err.message });
}
});
// Get Project Details (with nested populate)
app.get("/projects/:id", async (req, res) => {
try {
const project = await Project.findById(req.params.id)
.populate("teams")
.populate({

path: "tasks",
populate: { path: "assignedTeam" }
});
res.json(project);
} catch (err) {
res.status(500).json({ error: err.message });
}
});
// Get Team Details (with project info)
app.get("/teams/:id", async (req, res) => {
try {
const team = await
Team.findById(req.params.id).populate("project");
res.json(team);
} catch (err) {
res.status(500).json({ error: err.message });
}
});
// Get Task Details (with project and team info)
app.get("/tasks/:id", async (req, res) => {
try {
const task = await Task.findById(req.params.id)
.populate("project")
.populate("assignedTeam");
res.json(task);
} catch (err) {
res.status(500).json({ error: err.message });
}
});
// Start application (connect to DB, then start the server)
startServer();