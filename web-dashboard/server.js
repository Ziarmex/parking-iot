const { createServer } = require("http")
const { parse } = require("url")
const next = require("next")
const WebSocket = require("ws")

const isDevelopment = process.env.NODE_ENV !== "production"
const nextApp = next({ dev: isDevelopment })
const requestHandler = nextApp.getRequestHandler()

const activeConnections = new Set()

function distributeToAll(message) {
  activeConnections.forEach((connection) => {
    if (connection.readyState === WebSocket.OPEN) {
      connection.send(message)
    }
  })
}

nextApp.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const urlData = parse(req.url, true)
    requestHandler(req, res, urlData)
  })

  const wsServer = new WebSocket.Server({ noServer: true })

  wsServer.on("connection", (ws) => {
    activeConnections.add(ws)
    console.log("New connection established. Active connections:", activeConnections.size)

    ws.on("message", (message) => {
      try {
        distributeToAll(message.toString())
      } catch (error) {
        console.error("Message distribution error:", error)
      }
    })

    ws.on("close", () => {
      activeConnections.delete(ws)
      console.log("Connection closed. Active connections:", activeConnections.size)
    })
  })

  httpServer.on("upgrade", (request, socket, head) => {
    const { pathname } = parse(request.url)

    if (pathname === "/ws") {
      wsServer.handleUpgrade(request, socket, head, (ws) => {
        wsServer.emit("connection", ws, request)
      })
    } else {
      socket.destroy()
    }
  })

  const PORT = process.env.PORT || 3000
  httpServer.listen(PORT, (err) => {
    if (err) throw err
    console.log(`> Server running on http://localhost:${PORT}`)
  })
})
