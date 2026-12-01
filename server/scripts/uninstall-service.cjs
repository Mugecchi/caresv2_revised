/* eslint-disable @typescript-eslint/no-require-imports */
const path = require("node:path");
const { Service } = require("node-windows");

const serverDir = path.resolve(__dirname, "..");
const scriptPath = path.join(serverDir, "dist", "server.js");

const svc = new Service({
  name: "CARES v2 Server",
  script: scriptPath,
  workingDirectory: serverDir
});

svc.on("uninstall", () => {
  console.log("CARES v2 Server service uninstalled.");
  console.log("Service exists:", svc.exists);
});

svc.on("error", (err) => {
  console.error("Service error:", err);
});

svc.uninstall();
