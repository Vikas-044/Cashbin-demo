const express = require("express");
const { initCasbin, authorize } = require("./authz");
require("dotenv").config();

const app = express();
app.use(express.json());

// DEMO simulated user
app.use((req, res, next) => {
  req.user = req.headers["x-user"] || "guest";
  next();
});

app.get("/", (req, res) => {
  res.send("Multi-organization RBAC running");
});

// ORG1 Routes
app.get("/org1/payroll", authorize("org1", "payroll", "read"), (req, res) =>
  res.json({ message: "ORG1 payroll" })
);

app.post("/org1/payroll", authorize("org1", "payroll", "write"), (req, res) =>
  res.json({ message: "ORG1 payroll updated" })
);

app.post(
  "/org1/leave/approve",
  authorize("org1", "leave", "approve"),
  (req, res) => res.json({ message: "ORG1 leave approved" })
);

// ORG2 Routes
app.get("/org2/payroll", authorize("org2", "payroll", "read"), (req, res) =>
  res.json({ message: "ORG2 payroll" })
);

app.post("/org2/payroll", authorize("org2", "payroll", "write"), (req, res) =>
  res.json({ message: "ORG2 payroll updated" })
);

app.post(
  "/org2/leave/approve",
  authorize("org2", "leave", "approve"),
  (req, res) => res.json({ message: "ORG2 leave approved" })
);

initCasbin().then(() => {
  app.listen(8000, () => console.log("Server running on 3000"));
});
