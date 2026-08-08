<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useTodoStore } from '../stores/todos';
import { useAuthStore } from '../stores/auth';
import { useRouter } from 'vue-router';
import TodoFilters from '../components/TodoFilters.vue';
import TodoItem from '../components/TodoItem.vue';
import TodoFormModal from '../components/TodoFormModal.vue';
import type { Todo, TodoFilters as Filters, CreateTodoPayload } from '../types/todo';
import Pagination from '../components/Pagination.vue';

const todoStore = useTodoStore();
const authStore = useAuthStore();
const router = useRouter();

const showModal = ref(false);
const editingTodo = ref<Todo | null>(null);
const banner = ref<{ type: 'error' | 'success'; message: string } | null>(null);

onMounted(() => {
  todoStore.fetchTodos();
});

function handleFilterChange(filters: Filters) {
  todoStore.fetchTodos(filters, 1);
}

function handlePageChange(page: number) {
  todoStore.goToPage(page);
}

function openCreateModal() {
  editingTodo.value = null;
  showModal.value = true;
}

function openEditModal(todo: Todo) {
  editingTodo.value = todo;
  showModal.value = true;
}

async function handleSave(payload: CreateTodoPayload) {
  let success: boolean;
  if (editingTodo.value) {
    const result = await todoStore.updateTodo(editingTodo.value.id, payload);
    success = result.success;
  } else {
    success = await todoStore.createTodo(payload);
  }

  if (success) {
    showModal.value = false;
    banner.value = { type: 'success', message: editingTodo.value ? 'Todo updated' : 'Todo created' };
    await todoStore.fetchTodos();
  } else {
    banner.value = { type: 'error', message: todoStore.error || 'Something went wrong' };
  }
  setTimeout(() => (banner.value = null), 3000);
}

async function handleStatusChange(todo: Todo, status: string) {
  const result = await todoStore.updateTodo(todo.id, { status: status as any });
  if (result.success) {
    if (result.newRecurringTodo) {
      banner.value = { type: 'success', message: `Completed! Next occurrence created for "${todo.name}".` };
    }
    await todoStore.fetchTodos();
  } else {
    const blockedNames = (result as any).blockedBy?.map((b: any) => b.name).join(', ');
    banner.value = {
      type: 'error',
      message: blockedNames
        ? `Cannot start: waiting on ${blockedNames}`
        : todoStore.error || 'Update failed',
    };
  }
  setTimeout(() => (banner.value = null), 4000);
}

async function handleDelete(todo: Todo) {
  if (!confirm(`Delete "${todo.name}"?`)) return;

  const result = await todoStore.deleteTodo(todo.id);
  if (result === true) {
    banner.value = { type: 'success', message: 'Todo deleted' };
    await todoStore.fetchTodos();
  } else {
    const dependentNames = (result as any).dependents?.map((d: any) => d.name).join(', ');
    banner.value = {
      type: 'error',
      message: dependentNames
        ? `Cannot delete: "${dependentNames}" depends on this task`
        : todoStore.error || 'Delete failed',
    };
  }
  setTimeout(() => (banner.value = null), 4000);
}

function handleLogout() {
  authStore.logout();
  router.push('/login');
}
</script>

<template>
  <div class="page">
    <header>
      <h1>My Todos</h1>
      <div>
        <span class="user-email">{{ authStore.user?.email }}</span>
        <button @click="handleLogout">Logout</button>
      </div>
    </header>

    <div v-if="banner" class="banner" :class="banner.type">{{ banner.message }}</div>

    <TodoFilters @change="handleFilterChange" />

    <button class="new-todo-btn" @click="openCreateModal">+ New Todo</button>

    <p v-if="todoStore.loading">Loading...</p>
    <p v-else-if="todoStore.todos.length === 0" class="empty">No todos found.</p>

    <ul class="todo-list">
      <TodoItem
        v-for="todo in todoStore.todos"
        :key="todo.id"
        :todo="todo"
        @edit="openEditModal"
        @delete="handleDelete"
        @statusChange="handleStatusChange"
      />
    </ul>

    <p class="total">{{ todoStore.total }} total todos</p>

    <Pagination
      :current-page="todoStore.currentPage"
      :total-pages="todoStore.totalPages"
      @change="handlePageChange"
    />

    <TodoFormModal
      v-if="showModal"
      :todo="editingTodo"
      :available-todos="todoStore.todos"
      @save="handleSave"
      @close="showModal = false"
    />
  </div>
</template>

<style scoped>
.page {
  max-width: 800px;
  margin: 2rem auto;
  padding: 0 1rem 3rem;
}
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}
.user-email {
  color: #666;
  margin-right: 1rem;
  font-size: 0.9rem;
}
button {
  padding: 0.5rem 1rem;
  border-radius: 4px;
  border: 1px solid #ccc;
  background: white;
  cursor: pointer;
}
.new-todo-btn {
  background: #2563eb;
  color: white;
  border: none;
  margin-bottom: 1rem;
}
.banner {
  padding: 0.6rem 1rem;
  border-radius: 4px;
  margin-bottom: 1rem;
  font-size: 0.9rem;
}
.banner.success {
  background: #d1fae5;
  color: #065f46;
}
.banner.error {
  background: #fee2e2;
  color: #991b1b;
}
.todo-list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.empty {
  color: #888;
  text-align: center;
  padding: 2rem;
}
.total {
  color: #888;
  font-size: 0.85rem;
  text-align: right;
}
</style>