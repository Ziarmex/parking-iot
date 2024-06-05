// WebSocket connection management interface

const connectionPool: Set<WebSocket> = new Set()

export function registerConnection(connection: WebSocket): void {
  connectionPool.add(connection)
}

export function unregisterConnection(connection: WebSocket): void {
  connectionPool.delete(connection)
}

export function propagateMessage(message: string): void {
  connectionPool.forEach((connection) => {
    if (connection.readyState === WebSocket.OPEN) {
      connection.send(message)
    }
  })
}

export function getConnectionCount(): number {
  return connectionPool.size
}
