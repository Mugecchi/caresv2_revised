/* eslint-disable @typescript-eslint/no-require-imports */
const path = require("node:path");
const { Service } = require("node-windows");

const serverDir = path.resolve(__dirname, "..");
const scriptPath = path.join(serverDir, "dist", "server.js");

const svc = new Service({
  name: "CARES v2 Server",
  description: "CARES Legislative & Ordinances Repository (Express API + SPA)",
  script: scriptPath,
  workingDirectory: serverDir,
  wait: 2,
  grow: 0.5,
  maxRestarts: 40,
  env: [
    {
      name: "NODE_ENV",
      value: "production"
    }
  ]
});

svc.on("install", () => {
  console.log("CARES v2 Server service installed. Starting service...");
  svc.start();
});

svc.on("alreadyinstalled", () => {
  console.log("CARES v2 Server service is already installed.");
});

svc.on("start", () => {
  console.log("CARES v2 Server service started successfully.");
});

svc.on("error", (err) => {
  console.error("Service error:", err);
});

svc.install();
