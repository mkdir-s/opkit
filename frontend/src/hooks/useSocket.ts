import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import { TaskStatus } from '../types'

interface StatusChangedPayload {
  id: string
  status: TaskStatus
  timestamp: string
}

export function useSocket(
  isAuthenticated: boolean,
  onStatusChanged: (id: string, status: TaskStatus) => void,
) {
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (!isAuthenticated) return

    const socket = io('http://localhost:3000', { transports: ['websocket'] })
    socketRef.current = socket

    socket.on('task:status_changed', (payload: StatusChangedPayload) => {
      onStatusChanged(payload.id, payload.status)
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [isAuthenticated, onStatusChanged])

  return socketRef
}
