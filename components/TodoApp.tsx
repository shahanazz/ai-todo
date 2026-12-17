"use client";

import { useState, useSyncExternalStore } from "react";
import TodoForm from "@/components/TodoForm";
import TodoList from "@/components/TodoList";
import {
  getServerTodosSnapshot,
  getTodosSnapshot,
  saveTodos,
  subscribeToTodos,
} from "@/lib/todoStorage";
import type { Todo } from "@/types/todo";

type TodoFilter = "all" | "active" | "completed";
type TodoSort =
  | "newest"
  | "oldest"
  | "alphabetical-asc"
  | "alphabetical-desc";

const filters: { value: TodoFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

const sortOptions: { value: TodoSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "alphabetical-asc", label: "A–Z" },
  { value: "alphabetical-desc", label: "Z–A" },
];

function isValidCreatedAt(todo: Todo): todo is Todo & { createdAt: number } {
  return (
    typeof todo.createdAt === "number" && Number.isFinite(todo.createdAt)
  );
}

export default function TodoApp() {
  const todos = useSyncExternalStore(
    subscribeToTodos,
    getTodosSnapshot,
    getServerTodosSnapshot,
  );
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saved" | "not-persisted"
  >("idle");
  const [filter, setFilter] = useState<TodoFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<TodoSort>("newest");

  const allCount = todos.length;
  const activeCount = todos.filter((todo) => !todo.completed).length;
  const completedCount = todos.filter((todo) => todo.completed).length;

  let visibleTodos = todos;

  if (filter === "active") {
    visibleTodos = todos.filter((todo) => !todo.completed);
  } else if (filter === "completed") {
    visibleTodos = todos.filter((todo) => todo.completed);
  }

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();

  if (normalizedSearchQuery) {
    visibleTodos = visibleTodos.filter((todo) =>
      todo.title.toLowerCase().includes(normalizedSearchQuery),
    );
  }

  const sortedTodos = [...visibleTodos];

  if (sort === "alphabetical-asc" || sort === "alphabetical-desc") {
    const direction = sort === "alphabetical-asc" ? 1 : -1;

    sortedTodos.sort((a, b) => {
      const comparison =
        direction * a.title.toLocaleLowerCase().localeCompare(b.title.toLocaleLowerCase());

      return comparison || a.title.localeCompare(b.title);
    });
  } else {
    const timestamped = sortedTodos
      .map((todo, originalIndex) => ({ todo, originalIndex }))
      .filter(({ todo }) => isValidCreatedAt(todo))
      .map(({ todo, originalIndex }) => ({
        todo: todo as Todo & { createdAt: number },
        originalIndex,
      }));
    const legacy = sortedTodos
      .map((todo, originalIndex) => ({ todo, originalIndex }))
      .filter(({ todo }) => !isValidCreatedAt(todo));

    timestamped.sort((a, b) =>
      sort === "newest"
        ? b.todo.createdAt - a.todo.createdAt
        : a.todo.createdAt - b.todo.createdAt,
    );
    legacy.sort((a, b) => a.originalIndex - b.originalIndex);

    sortedTodos.splice(
      0,
      sortedTodos.length,
      ...(sort === "newest"
        ? [
            ...timestamped.map(({ todo }) => todo),
            ...legacy.map(({ todo }) => todo),
          ]
        : [
            ...legacy.map(({ todo }) => todo),
            ...timestamped.map(({ todo }) => todo),
          ]),
    );
  }

  let emptyMessage = "No tasks yet.";

  if (normalizedSearchQuery && visibleTodos.length === 0) {
    emptyMessage = "No tasks match your search";
  } else if (filter === "active" && visibleTodos.length === 0) {
    emptyMessage = "No active tasks";
  } else if (filter === "completed" && visibleTodos.length === 0) {
    emptyMessage = "No completed tasks";
  }

  function addTodo(title: string) {
    const todo: Todo = {
      id: crypto.randomUUID(),
      title,
      completed: false,
      createdAt: Date.now(),
    };

    const nextTodos = [...todos, todo];

    setSaveStatus(saveTodos(nextTodos) ? "saved" : "not-persisted");
  }

  function toggleTodo(id: string) {
    const nextTodos = todos.map((todo) =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo,
    );

    setSaveStatus(saveTodos(nextTodos) ? "saved" : "not-persisted");
  }

  function deleteTodo(id: string) {
    const nextTodos = todos.filter((todo) => todo.id !== id);

    setSaveStatus(saveTodos(nextTodos) ? "saved" : "not-persisted");
  }

  function editTodo(id: string, newTitle: string) {
    const nextTodos = todos.map((todo) =>
      todo.id === id ? { ...todo, title: newTitle } : todo,
    );

    setSaveStatus(saveTodos(nextTodos) ? "saved" : "not-persisted");
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <section className="space-y-6">
        <header>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950">
            Todo
          </h1>
        </header>

        <TodoForm onAddTodo={addTodo} />
        {saveStatus === "not-persisted" && (
          <p role="alert" className="text-sm text-amber-700">
            Your change is available for this session, but browser storage could not save it.
          </p>
        )}
        <div>
          <label htmlFor="todo-search" className="sr-only">
            Search tasks
          </label>
          <input
            id="todo-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search tasks"
            className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-zinc-950 outline-none focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          />
        </div>
        <div
          role="group"
          aria-label="Filter tasks"
          className="flex flex-wrap gap-2"
        >
          {filters.map((option) => {
            const count =
              option.value === "all"
                ? allCount
                : option.value === "active"
                  ? activeCount
                  : completedCount;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
                className={`rounded-md border px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 ${
                  filter === option.value
                    ? "border-zinc-950 bg-zinc-950 text-white"
                    : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                {option.label} ({count})
              </button>
            );
          })}
        </div>
        <div>
          <label htmlFor="todo-sort" className="block text-sm font-medium text-zinc-700">
            Sort tasks
          </label>
          <select
            id="todo-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as TodoSort)}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-zinc-950 focus:border-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-950/10 sm:w-auto"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <TodoList
          todos={sortedTodos}
          emptyMessage={emptyMessage}
          onToggleTodo={toggleTodo}
          onDeleteTodo={deleteTodo}
          onEditTodo={editTodo}
        />
      </section>
    </main>
  );
}
