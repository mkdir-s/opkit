import { useState, useEffect, useCallback } from 'react'
import { Task, TaskStatus } from '../types'
import * as tasksApi from '../api/tasks'

export function useTasks(isAuthenticated: boolean) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchTasks = useCallback(async () => {
    if (!isAuthenticated) return
    setLoading(true)
    try {
      const data = await tasksApi.getTasks()
      setTasks(data)
    } catch {
      setError('Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  const addTask = useCallback(async (title: string, description?: string) => {
    const task = await tasksApi.createTask(title, description)
    setTasks((prev) => [task, ...prev])
    return task
  }, [])

  const changeStatus = useCallback(async (id: string, status: TaskStatus) => {
    const updated = await tasksApi.updateTask(id, { status })
    setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)))
    return updated
  }, [])

  const removeTask = useCallback(async (id: string) => {
    await tasksApi.deleteTask(id)
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Called from WebSocket events
  const applyStatusUpdate = useCallback((id: string, status: TaskStatus) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t)),
    )
  }, [])

  return { tasks, loading, error, addTask, changeStatus, removeTask, applyStatusUpdate, refetch: fetchTasks }
}
