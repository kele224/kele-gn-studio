// {{APP_NAME}} (Node.js API) — {{SIGNATURE}}
import http from "node:http";

const PORT = Number(process.env.PORT || 3000);
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({
    app: "{{APP_NAME}}",
    id: "{{APP_ID}}",
    path: req.url,
    signature: "{{SIGNATURE}}"
  }));
});

server.listen(PORT, () => {
  console.log(`{{APP_NAME}} actif sur http://localhost:${PORT} — {{SIGNATURE}}`);
});
