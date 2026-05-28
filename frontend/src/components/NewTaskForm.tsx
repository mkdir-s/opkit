import { useState, FormEvent } from 'react'

interface Props {
  onAdd: (title: string, description?: string) => Promise<unknown>
}

export default function NewTaskForm({ onAdd }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      setError('Title is required')
      return
    }
    setLoading(true)
    setError('')
    try {
      await onAdd(title.trim(), description.trim() || undefined)
      setTitle('')
      setDescription('')
      setOpen(false)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create task')
    } finally {
      setLoading(false)
    }
  }

  if (!open) {
    return (
      <button className="btn-new-task" onClick={() => setOpen(true)}>
        + New task
      </button>
    )
  }

  return (
    <form className="new-task-form" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Task title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        autoFocus
        maxLength={200}
      />
      <textarea
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={2}
      />
      {error && <p className="error">{error}</p>}
      <div className="new-task-actions">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Adding...' : 'Add task'}
        </button>
        <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  )
}
