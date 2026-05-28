import client from './client'
import { Task, TaskStatus } from '../types'

export const getTasks = () =>
  client.get<Task[]>('/tasks').then((r) => r.data)

export const createTask = (title: string, description?: string) =>
  client.post<Task>('/tasks', { title, description }).then((r) => r.data)

export const updateTask = (id: string, data: { title?: string; description?: string; status?: TaskStatus }) =>
  client.patch<Task>(`/tasks/${id}`, data).then((r) => r.data)

export const deleteTask = (id: string) =>
  client.delete(`/tasks/${id}`).then((r) => r.data)
