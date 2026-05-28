import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { User, TaskStatus } from '../types'
import { useTasks } from '../hooks/useTasks'
import { useSocket } from '../hooks/useSocket'
import TaskCard from '../components/TaskCard'
import NewTaskForm from '../components/NewTaskForm'

interface Props {
  user: User
  onLogout: () => void
}

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'TODO', label: 'To Do' },
  { status: 'IN_PROGRESS', label: 'In Progress' },
  { status: 'DONE', label: 'Done' },
]

export default function TasksPage({ user, onLogout }: Props) {
  const navigate = useNavigate()
  const { tasks, loading, error, addTask, changeStatus, removeTask, applyStatusUpdate } =
    useTasks(true)

  const handleStatusChanged = useCallback(
    (id: string, status: TaskStatus) => {
      applyStatusUpdate(id, status)
    },
    [applyStatusUpdate],
  )

  useSocket(true, handleStatusChanged)

  function handleLogout() {
    onLogout()
    navigate('/login')
  }

  return (
    <div className="app-layout">
      <header className="app-header">
        <span className="app-logo">OpKit</span>
        <div className="header-right">
          <span className="user-email">{user.email}</span>
          <button className="btn-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="main-content">
        <div className="board-toolbar">
          <h2>My tasks</h2>
          <NewTaskForm onAdd={addTask} />
        </div>

        {loading && <p className="state-msg">Loading...</p>}
        {error && <p className="state-msg error">{error}</p>}

        {!loading && (
          <div className="kanban-board">
            {COLUMNS.map(({ status, label }) => {
              const col = tasks.filter((t) => t.status === status)
              return (
                <div key={status} className="kanban-col">
                  <div className="kanban-col-header">
                    <span className="kanban-col-title">{label}</span>
                    <span className="kanban-col-count">{col.length}</span>
                  </div>
                  <div className="kanban-col-body">
                    {col.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onStatusChange={changeStatus}
                        onDelete={removeTask}
                      />
                    ))}
                    {col.length === 0 && (
                      <p className="col-empty">No tasks</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
