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
          <option :value="undefined">None</option>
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

      <label>
        Depends on
        <select v-model="form.dependsOnIds" multiple size="4">
          <option v-for="t in dependencyOptions" :key="t.id" :value="t.id">
            {{ t.name }} ({{ formatEnumLabel(t.status) }})
          </option>
        </select>
      </label>

      <div class="modal-actions">
        <button type="button" @click="emit('close')">Cancel</button>
        <button type="submit" class="primary">Save</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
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