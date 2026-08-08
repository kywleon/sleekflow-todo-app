import { defineStore } from 'pinia';
import { ref } from 'vue';
import client from '../api/client';
import type { Todo, TodoFilters, CreateTodoPayload, UpdateTodoPayload } from '../types/todo';

export const useTodoStore = defineStore('todos', () => {
  const todos = ref<Todo[]>([]);
  const total = ref(0);
  const totalPages = ref(0);
  const currentPage = ref(1);
  const currentFilters = ref<TodoFilters>({});
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchTodos(filters: TodoFilters = {}, page = 1) {
    loading.value = true;
    error.value = null;
    currentFilters.value = filters;
    currentPage.value = page;
    try {
      const params = Object.fromEntries(
        Object.entries({ ...filters, page, limit: filters.limit || 20 }).filter(
          ([, v]) => v !== undefined && v !== ''
        )
      );
      const res = await client.get('/todos', { params });
      todos.value = res.data.data;
      total.value = res.data.pagination.total;
      totalPages.value = res.data.pagination.totalPages;
      currentPage.value = res.data.pagination.page;
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Failed to load todos';
    } finally {
      loading.value = false;
    }
  }

  function goToPage(page: number) {
    fetchTodos(currentFilters.value, page);
  }

  async function createTodo(payload: CreateTodoPayload) {
    error.value = null;
    try {
      await client.post('/todos', payload);
      return true;
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Failed to create todo';
      return false;
    }
  }

  async function updateTodo(id: string, payload: UpdateTodoPayload) {
    error.value = null;
    try {
      const res = await client.patch(`/todos/${id}`, payload);
      return { success: true, newRecurringTodo: res.data.newRecurringTodo };
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Failed to update todo';
      return { success: false, blockedBy: err.response?.data?.blockedBy };
    }
  }

  async function deleteTodo(id: string) {
    error.value = null;
    try {
      await client.delete(`/todos/${id}`);
      return true;
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Failed to delete todo';
      return { success: false, dependents: err.response?.data?.dependents };
    }
  }

  return {
    todos,
    total,
    totalPages,
    currentPage,
    currentFilters,
    loading,
    error,
    fetchTodos,
    goToPage,
    createTodo,
    updateTodo,
    deleteTodo,
  };
});