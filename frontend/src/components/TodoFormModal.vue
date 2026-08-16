<script setup lang="ts">
import { reactive, watch } from 'vue';
import type { Todo, CreateTodoPayload, Priority, RecurrenceType } from '../types/todo';
import { formatEnumLabel } from '../utils/format';

const props = defineProps<{
  todo?: Todo | null;
  availableTodos: Todo[]; // for dependency selection
}>();

const emit = defineEmits<{
  save: [payload: CreateTodoPayload];
  close: [];
}>();

const form = reactive<CreateTodoPayload>({
  name: '',
  description: '',
  dueDate: '',
  priority: 'MEDIUM' as Priority,
  recurrenceType: undefined,
  recurrenceInterval: undefined,
  dependsOnIds: [],
});

watch(
  () => props.todo,
  (todo) => {
    if (todo) {
      form.name = todo.name;
      form.description = todo.description || '';
      form.dueDate = todo.dueDate ? todo.dueDate.slice(0, 10) : '';
      form.priority = todo.priority;
      form.recurrenceType = todo.recurrenceType || undefined;
      form.recurrenceInterval = todo.recurrenceInterval || undefined;
      form.dependsOnIds = todo.dependsOn.map((d) => d.dependencyTodoId);
    } else {
      form.name = '';
      form.description = '';
      form.dueDate = '';
      form.priority = 'MEDIUM';
      form.recurrenceType = undefined;
      form.recurrenceInterval = undefined;
      form.dependsOnIds = [];
    }
  },
  { immediate: true }
);

function handleSubmit() {
  const payload: CreateTodoPayload = {
    ...form,
    dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : undefined,
    recurrenceType: form.recurrenceType || null,
    recurrenceInterval: form.recurrenceType ? form.recurrenceInterval : null,
  };
  emit('save', payload);
}

// A todo can't depend on itself, and shouldn't list already-completed circular options loosely —
// keep it simple: exclude self from the list
const dependencyOptions = props.availableTodos.filter((t) => t.id !== props.todo?.id);
</script>

<template>
  <div class="overlay" @click.self="emit('close')">
    <form class="modal" @submit.prevent="handleSubmit">
      <h2>{{ todo ? 'Edit Todo' : 'New Todo' }}</h2>

      <label>
        Name
        <input v-model="form.name" required />
      </label>

      <label>
        Description
        <textarea v-model="form.description" rows="2"></textarea>
      </label>

      <label>
        Due Date
        <input v-model="form.dueDate" type="date" />
      </label>

      <label>
        Priority
        <select v-model="form.priority">
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
        </select>
      </label>

      <label>
        Recurrence
        <select v-model="form.recurrenceType">
          <option value="">None</option>
          <option value="DAILY">Daily</option>
          <option value="WEEKLY">Weekly</option>
          <option value="MONTHLY">Monthly</option>
          <option value="CUSTOM">Custom (days)</option>
        </select>
      </label>

      <label v-if="form.recurrenceType === 'CUSTOM'">
        Repeat every N days
        <input v-model.number="form.recurrenceInterval" type="number" min="1" />
      </label>

      <div class="form-group">
        <label>Depends on</label>
        <div class="checkbox-list">
          <label v-for="t in dependencyOptions" :key="t.id" class="checkbox-item">
            <input
              type="checkbox"
              :value="t.id"
              v-model="form.dependsOnIds"
            />
            {{ t.name }} ({{ formatEnumLabel(t.status) }})
          </label>
          <p v-if="dependencyOptions.length === 0" class="empty-hint">No other todos available</p>
        </div>
      </div>

      <div class="modal-actions">
        <button type="button" @click="emit('close')">Cancel</button>
        <button type="submit" class="primary">Save</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: #444;
}
.checkbox-list {
  max-height: 140px;
  overflow-y: auto;
  border: 1px solid #ccc;
  border-radius: 4px;
  padding: 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.checkbox-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  color: #333;
  cursor: pointer;
}
.checkbox-item input {
  width: auto;
  flex-shrink: 0;
  cursor: pointer;
}
.empty-hint {
  color: #999;
  font-size: 0.8rem;
  margin: 0;
}
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
}
.modal {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  width: 400px;
  max-height: 90vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: #444;
}
input, select, textarea {
  padding: 0.5rem;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 0.9rem;
  font-family: inherit;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.5rem;
}
button {
  padding: 0.5rem 1rem;
  border-radius: 4px;
  border: 1px solid #ccc;
  background: white;
  cursor: pointer;
}
button.primary {
  background: #2563eb;
  color: white;
  border: none;
}
</style>