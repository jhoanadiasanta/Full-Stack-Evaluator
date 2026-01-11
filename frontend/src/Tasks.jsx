import { useEffect, useMemo, useState } from "react";
import api from "./api/axios";
import { DEFAULT_USER_ID } from "./constants/User";
import "./Tasks.css";

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);

  // Form states
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [togglingId, setTogglingId] = useState(null);

  // ⭐ NEW INTERACTIVE STATES
  const [filter, setFilter] = useState("all"); // all | done | pending
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get("/tasks");
      setTasks(Array.isArray(response.data) ? response.data : []);
    } catch {
      setError("Failed to load tasks. Please try again.");
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  const showSuccessMessage = (message) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const showErrorMessage = (message) => {
    setError(message);
    setTimeout(() => setError(null), 5000);
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    const title = newTaskTitle.trim();

    if (!title) return showErrorMessage("Task title cannot be empty");

    try {
      setIsCreating(true);
      const response = await api.post("/tasks", {
        Title: title,
        IsDone: false,
        UserId: DEFAULT_USER_ID,
      });

      setTasks([...tasks, response.data]);
      setNewTaskTitle("");
      showSuccessMessage("Task created!");
    } catch {
      showErrorMessage("Failed to create task");
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleTask = async (task) => {
    try {
      setTogglingId(task.id);
      const response = await api.put(`/tasks/${task.id}`, {
        title: task.title,
        isDone: !task.isDone,
        userId: task.userId,
      });

      setTasks(tasks.map((t) => (t.id === task.id ? response.data : t)));
    } catch {
      showErrorMessage("Failed to update task");
    } finally {
      setTogglingId(null);
    }
  };

  const startEditing = (task) => {
    setEditingId(task.id);
    setEditingTitle(task.title);
  };

  const handleUpdateTask = async (taskId) => {
    const title = editingTitle.trim();
    if (!title) return;

    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    try {
      const response = await api.put(`/tasks/${taskId}`, {
        title,
        isDone: task.isDone,
        userId: task.userId,
      });

      setTasks(tasks.map((t) => (t.id === taskId ? response.data : t)));
      setEditingId(null);
      setEditingTitle("");
      showSuccessMessage("Task updated!");
    } catch {
      showErrorMessage("Failed to update task");
    }
  };

  const handleDeleteTask = async () => {
    if (!taskToDelete) return;

    try {
      await api.delete(`/tasks/${taskToDelete.id}`);
      setTasks(tasks.filter((t) => t.id !== taskToDelete.id));
      setTaskToDelete(null);
      showSuccessMessage("Task deleted!");
    } catch {
      showErrorMessage("Failed to delete task");
    }
  };

  // ⭐ FILTER + SEARCH (MEMOIZED)
  const filteredTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        if (filter === "done") return task.isDone;
        if (filter === "pending") return !task.isDone;
        return true;
      })
      .filter((task) =>
        task.title.toLowerCase().includes(search.toLowerCase())
      );
  }, [tasks, filter, search]);

  if (loading) {
    return (
      <div className="tasks-container">
        <h2>Tasks</h2>
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading tasks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="tasks-container">
      <h2>Tasks ({filteredTasks.length})</h2>

      {successMessage && (
        <div className="success-message">✓ {successMessage}</div>
      )}

      {error && (
        <div className="error-message-banner">
          ⚠️ {error}
          <button className="close-error" onClick={() => setError(null)}>
            ×
          </button>
        </div>
      )}

      {/* ⭐ SEARCH + FILTER */}
      <div className="form-group">
        <input
          type="text"
          placeholder="Search tasks..."
          className="task-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="task-input"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All</option>
          <option value="done">Completed</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      <form onSubmit={handleCreateTask} className="create-task-form">
        <div className="form-group">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Enter task title..."
            className="task-input"
          />
          <button className="btn btn-primary" disabled={isCreating}>
            Add Task
          </button>
        </div>
      </form>

      {filteredTasks.length === 0 ? (
        <div className="empty-container">
          <p>No tasks found.</p>
        </div>
      ) : (
        <ul className="tasks-list">
          {filteredTasks.map((task) => (
            <li key={task.id} className="task-item">
              {editingId === task.id ? (
                <>
                  <input
                    className="task-edit-input"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                  />
                  <div className="task-edit-actions">
                    <button
                      className="btn btn-save"
                      onClick={() => handleUpdateTask(task.id)}
                    >
                      Save
                    </button>
                    <button
                      className="btn btn-cancel"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="task-content">
                    <span
                      className={
                        task.isDone ? "task-completed" : "task-pending"
                      }
                    >
                      {task.title}
                    </span>
                    <span
                      className="task-status"
                      style={{
                        color: task.isDone ? "#10b981" : "#ef4444",
                        fontWeight: "bold",
                      }}
                    >
                    </span>
                  </div>
                  <div className="task-actions">
                    <button
                      className="btn btn-toggle"
                      onClick={() => handleToggleTask(task)}
                    >
                      ✓
                    </button>
                    <button
                      className="btn btn-edit"
                      onClick={() => startEditing(task)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-delete"
                      onClick={() => setTaskToDelete(task)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {taskToDelete && (
        <div className="delete-confirmation-overlay">
          <div className="delete-confirmation-dialog">
            <h3>Delete Task?</h3>
            <p>{taskToDelete.title}</p>
            <div className="confirmation-actions">
              <button
                className="btn btn-confirm-delete"
                onClick={handleDeleteTask}
              >
                Delete
              </button>
              <button
                className="btn btn-cancel"
                onClick={() => setTaskToDelete(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Tasks;
