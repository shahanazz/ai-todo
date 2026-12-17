import { useState } from "react";
import type { FormEvent } from "react";
import type { Todo } from "@/types/todo";

type TodoItemProps = {
  todo: Todo;
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
  onEditTodo: (id: string, newTitle: string) => void;
};

export default function TodoItem({
  todo,
  onToggleTodo,
  onDeleteTodo,
  onEditTodo,
}: TodoItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");

  function startEditing() {
    setEditTitle(todo.title);
    setIsEditing(true);
  }

  function cancelEditing() {
    setEditTitle(todo.title);
    setIsEditing(false);
  }

  function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedTitle = editTitle.trim();

    if (!trimmedTitle) {
      return;
    }

    onEditTodo(todo.id, trimmedTitle);
    setEditTitle("");
    setIsEditing(false);
  }

  if (isEditing) {
    return (
      <li className="rounded-lg border border-zinc-200 bg-white p-3 shadow-sm sm:p-4">
        <form
          onSubmit={saveEdit}
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <label htmlFor={`edit-todo-${todo.id}`} className="sr-only">
            Edit task
          </label>
          <input
            id={`edit-todo-${todo.id}`}
            value={editTitle}
            onChange={(event) => setEditTitle(event.target.value)}
            className="min-w-0 flex-1 rounded-md border border-zinc-300 px-3 py-2 text-zinc-950 outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          />
          <div className="flex shrink-0 justify-end gap-2">
            <button
              type="submit"
              className="rounded-md bg-zinc-950 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
            >
              Save
            </button>
            <button
              type="button"
              onClick={cancelEditing}
              className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
            >
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white px-3 py-3 shadow-sm sm:px-4">
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={() => onToggleTodo(todo.id)}
        aria-label={`Mark "${todo.title}" as ${todo.completed ? "incomplete" : "completed"}`}
        className="size-4 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950"
      />
      <span
        className={`min-w-0 flex-1 break-words text-zinc-950 ${
          todo.completed ? "line-through text-zinc-500" : ""
        }`}
      >
        {todo.title}
      </span>
      <button
        type="button"
        onClick={startEditing}
        aria-label={`Edit "${todo.title}"`}
        title={`Edit "${todo.title}"`}
        className="shrink-0 rounded-md px-2 py-1 text-sm text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2"
      >
        Edit
      </button>
      <button
        type="button"
        onClick={() => onDeleteTodo(todo.id)}
        aria-label={`Delete "${todo.title}"`}
        title={`Delete "${todo.title}"`}
        className="ml-auto shrink-0 rounded-md px-2 py-1 text-lg leading-none text-zinc-500 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
      >
        <span aria-hidden="true">×</span>
      </button>
    </li>
  );
}
