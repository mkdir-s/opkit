import { Task, TaskStatus } from '../types'

interface Props {
  task: Task
  onStatusChange: (id: string, status: TaskStatus) => void
  onDelete: (id: string) => void
}

const STATUS_FLOW: Record<TaskStatus, TaskStatus | null> = {
  TODO: 'IN_PROGRESS',
  IN_PROGRESS: 'DONE',
  DONE: null,
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
}

export default function TaskCard({ task, onStatusChange, onDelete }: Props) {
  const nextStatus = STATUS_FLOW[task.status]

  return (
    <div className="task-card">
      <div className="task-card-header">
        <h4 className="task-title">{task.title}</h4>
        <button
          className="task-delete"
          onClick={() => onDelete(task.id)}
          title="Delete"
        >
          ×
        </button>
      </div>
      {task.description && (
        <p className="task-desc">{task.description}</p>
      )}
      <div className="task-footer">
        <span className={`task-badge task-badge--${task.status.toLowerCase().replace('_', '-')}`}>
          {STATUS_LABELS[task.status]}
        </span>
        {nextStatus && (
          <button
            className="btn-move"
            onClick={() => onStatusChange(task.id, nextStatus)}
          >
            → {STATUS_LABELS[nextStatus]}
          </button>
        )}
      </div>
    </div>
  )
}
