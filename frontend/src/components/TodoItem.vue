<script setup lang="ts">
import { computed } from 'vue';
import type { Todo } from '../types/todo';
import { formatEnumLabel } from '../utils/format';

const props = defineProps<{ todo: Todo }>();
const emit = defineEmits<{
  edit: [todo: Todo];
  delete: [todo: Todo];
  statusChange: [todo: Todo, status: string];
}>();

const isBlocked = computed(() => props.todo.dependsOn.some((d) => d.dependencyTodo.status !== 'COMPLETED'));

const statusOptions = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED'];

const priorityColors: Record<string, string> = {
  LOW: '#6b7280',
  MEDIUM: '#d97706',
  HIGH: '#dc2626',
};
</script>

<template>
  <li class="todo-item" :class="{ blocked: isBlocked }">
    <div class="main">
      <div class="title-row">
        <strong>{{ todo.name }}</strong>
        <span class="priority" :style="{ color: priorityColors[todo.priority] }">{{ todo.priority }}</span>
        <span v-if="isBlocked" class="blocked-badge">🔒 Blocked</span>
        <span v-if="todo.recurrenceType" class="recurring-badge">🔁 {{ formatEnumLabel(todo.recurrenceType) }}</span>
      </div>
      <p v-if="todo.description" class="description">{{ todo.description }}</p>
      <p v-if="todo.dueDate" class="due-date">Due: {{ new Date(todo.dueDate).toLocaleDateString() }}</p>
      <p v-if="todo.dependsOn.length > 0" class="dependencies">
        Depends on: {{ todo.dependsOn.map(d => d.dependencyTodo.name).join(', ') }}
      </p>
    </div>
    <div class="actions">
      <select
        :value="todo.status"
        @change="emit('statusChange', todo, ($event.target as HTMLSelectElement).value)"
        >
        <option v-for="s in statusOptions" :key="s" :value="s">{{ formatEnumLabel(s) }}</option>
        </select>
      <button @click="emit('edit', todo)">Edit</button>
      <button @click="emit('delete', todo)" class="danger">Delete</button>
    </div>
  </li>
</template>

<style scoped>
.todo-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  background: white;
  padding: 1rem;
  border-radius: 8px;
  margin-bottom: 0.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.todo-item.blocked {
  border-left: 4px solid #f59e0b;
}
.title-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.priority {
  font-size: 0.75rem;
  font-weight: 600;
}
.blocked-badge {
  font-size: 0.75rem;
  background: #fef3c7;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
}
.recurring-badge {
  font-size: 0.75rem;
  background: #dbeafe;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
}
.description {
  color: #666;
  font-size: 0.9rem;
  margin: 0.25rem 0;
}
.due-date, .dependencies {
  font-size: 0.8rem;
  color: #888;
  margin: 0.1rem 0;
}
.actions {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  align-items: stretch;
}
button {
  padding: 0.3rem 0.6rem;
  border: 1px solid #ccc;
  border-radius: 4px;
  background: white;
  cursor: pointer;
  font-size: 0.85rem;
}
button.danger {
  border-color: #dc2626;
  color: #dc2626;
}
select {
  padding: 0.3rem;
  border-radius: 4px;
  border: 1px solid #ccc;
  font-size: 0.85rem;
}
</style>