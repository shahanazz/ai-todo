import type { Todo } from "@/types/todo";

const TODO_STORAGE_KEY = "ai-todo.tasks";
const SERVER_TODOS_SNAPSHOT: Todo[] = [];

let browserTodosSnapshot: Todo[] = SERVER_TODOS_SNAPSHOT;
let browserSnapshotInitialized = false;
let browserStorageAvailable = true;
let cachedStoredValue: string | null = null;
let memoryTodosSnapshot: Todo[] = SERVER_TODOS_SNAPSHOT;
const listeners = new Set<() => void>();

function isTodo(value: unknown): value is Todo {
  if (!value || typeof value !== "object") {
    return false;
  }

  const todo = value as Record<string, unknown>;

  return (
    typeof todo.id === "string" &&
    typeof todo.title === "string" &&
    typeof todo.completed === "boolean"
  );
}

function parseTodos(storedTodos: string | null): Todo[] {
  if (!storedTodos) {
    return [];
  }

  try {
    const parsedTodos: unknown = JSON.parse(storedTodos);

    if (!Array.isArray(parsedTodos)) {
      return [];
    }

    return parsedTodos.filter(isTodo).map((todo) => {
      if (
        typeof todo.createdAt === "number" &&
        Number.isFinite(todo.createdAt)
      ) {
        return todo;
      }

      const { createdAt: _createdAt, ...legacyTodo } = todo as Todo & {
        createdAt?: unknown;
      };
      void _createdAt;

      return legacyTodo;
    });
  } catch {
    return [];
  }
}

function readStoredTodos(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const storedTodos = window.localStorage.getItem(TODO_STORAGE_KEY);
    browserStorageAvailable = true;
    return storedTodos;
  } catch {
    browserStorageAvailable = false;
    return null;
  }
}

function synchronizeBrowserSnapshot(): void {
  if (typeof window === "undefined") {
    return;
  }

  const storedTodos = readStoredTodos();

  if (!browserStorageAvailable) {
    browserTodosSnapshot = memoryTodosSnapshot;
  } else if (!browserSnapshotInitialized || storedTodos !== cachedStoredValue) {
    browserTodosSnapshot = parseTodos(storedTodos);
    cachedStoredValue = storedTodos;
    browserSnapshotInitialized = true;
  }
}

function emitChange(): void {
  listeners.forEach((listener) => listener());
}

export function getServerTodosSnapshot(): Todo[] {
  return SERVER_TODOS_SNAPSHOT;
}

export function getTodosSnapshot(): Todo[] {
  if (typeof window === "undefined") {
    return SERVER_TODOS_SNAPSHOT;
  }

  if (!browserSnapshotInitialized) {
    synchronizeBrowserSnapshot();
  } else {
    synchronizeBrowserSnapshot();
  }

  return browserTodosSnapshot;
}

export function subscribeToTodos(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window === "undefined") {
    return () => listeners.delete(listener);
  }

  function handleStorage(event: StorageEvent) {
    if (event.key === TODO_STORAGE_KEY || event.key === null) {
      browserSnapshotInitialized = false;
      synchronizeBrowserSnapshot();
      emitChange();
    }
  }

  window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

export function saveTodos(todos: Todo[]): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    window.localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(todos));
    memoryTodosSnapshot = todos;
    browserTodosSnapshot = todos;
    cachedStoredValue = JSON.stringify(todos);
    browserSnapshotInitialized = true;
    browserStorageAvailable = true;
    emitChange();
    return true;
  } catch {
    memoryTodosSnapshot = todos;
    browserTodosSnapshot = todos;
    browserStorageAvailable = false;
    emitChange();
    return false;
  }
}
