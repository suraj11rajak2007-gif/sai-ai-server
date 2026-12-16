
const http = require("http");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    return res.end("Sai AI Server is running!");
  }

  if (req.method !== "POST" || req.url !== "/chat") {
    res.writeHead(404);
    return res.end("Not Found");
  }

  if (!API_KEY) {
    res.writeHead(500);
    return res.end(JSON.stringify({ error: "API key not configured" }));
  }

  let body = "";

  req.on("data", chunk => {
    body += chunk;
    if (body.length > 100000) req.destroy();
  });

  req.on("end", async () => {
    try {
      const data = JSON.parse(body);

      if (!Array.isArray(data.messages)) {
        throw new Error("Messages are required");
      }

      const messages = data.messages
        .filter(m => ["user", "assistant"].includes(m.role))
        .map(m => ({
          role: m.role,
          content: String(m.content || "")
        }));

      const response = await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${API_KEY}`
          },
          body: JSON.stringify({
            model: MODEL,
            input: messages
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error?.message || "AI request failed");
      }

      const answer = (result.output || [])
        .filter(item => item.type === "message")
        .flatMap(item => item.content || [])
        .filter(item => item.type === "output_text")
        .map(item => item.text)
        .join("\n");

      res.writeHead(200, {
        "Content-Type": "application/json"
      });

      res.end(JSON.stringify({ reply: answer }));

    } catch (error) {
      res.writeHead(500, {
        "Content-Type": "application/json"
      });

      res.end(JSON.stringify({
        error: error.message
      }));
    }
  });
});

server.listen(PORT, () => {
  console.log("Sai AI Server running on port " + PORT);
});

