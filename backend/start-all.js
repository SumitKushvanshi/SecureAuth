const { spawn } = require("child_process");
const path = require("path");

const processes = [
  { name: "SecureAuth IdP (:5000)", cwd: __dirname, script: "server.js" },
  { name: "App 1 HR Portal (:3001)", cwd: path.join(__dirname, "apps", "app1"), script: "server.js" },
  { name: "App 2 CRM App (:3002)", cwd: path.join(__dirname, "apps", "app2"), script: "server.js" },
  { name: "App 3 Billing Portal (:3003)", cwd: path.join(__dirname, "apps", "app3"), script: "server.js" },
  { name: "App 4 Admin Console (:3004)", cwd: path.join(__dirname, "apps", "app4"), script: "server.js" },
];

const children = processes.map((proc) => {
  const child = spawn(process.execPath, [proc.script], {
    cwd: proc.cwd,
    stdio: ["ignore", "pipe", "pipe"],
  });

  child.stdout.on("data", (data) => {
    process.stdout.write(`[${proc.name}] ${data}`);
  });

  child.stderr.on("data", (data) => {
    process.stderr.write(`[${proc.name} ERR] ${data}`);
  });

  child.on("exit", (code) => {
    console.log(`[${proc.name}] exited with code ${code}`);
  });

  return child;
});

function shutdown() {
  console.log("\nShutting down all SecureAuth SSO servers...");
  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
