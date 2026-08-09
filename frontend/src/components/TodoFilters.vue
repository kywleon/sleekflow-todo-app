<script setup lang="ts">
import { reactive, watch } from 'vue';
import type { TodoFilters } from '../types/todo';

const emit = defineEmits<{ change: [filters: TodoFilters] }>();

const defaultFilters: TodoFilters = {
  status: undefined,
  priority: undefined,
  dependencyStatus: undefined,
  sortBy: undefined,
  sortOrder: 'asc',
};

const filters = reactive<TodoFilters>({ ...defaultFilters });

watch(filters, () => {
  emit('change', { ...filters });
}, { deep: true });

function resetFilters() {
  Object.assign(filters, defaultFilters);
}
</script>

<template>
  <div class="filters">
    <select v-model="filters.status">
      <option :value="undefined">All statuses</option>
      <option value="NOT_STARTED">Not Started</option>
      <option value="IN_PROGRESS">In Progress</option>
      <option value="COMPLETED">Completed</option>
      <option value="ARCHIVED">Archived</option>
    </select>

    <select v-model="filters.priority">
      <option :value="undefined">All priorities</option>
      <option value="LOW">Low</option>
      <option value="MEDIUM">Medium</option>
      <option value="HIGH">High</option>
    </select>

    <select v-model="filters.dependencyStatus">
      <option :value="undefined">All dependency status</option>
      <option value="blocked">Blocked</option>
      <option value="unblocked">Unblocked</option>
    </select>

    <select v-model="filters.sortBy">
      <option :value="undefined">Default order</option>
      <option value="dueDate">Sort by due date</option>
      <option value="priority">Sort by priority</option>
      <option value="status">Sort by status</option>
      <option value="name">Sort by name</option>
    </select>

    <select v-model="filters.sortOrder">
      <option value="asc">Ascending</option>
      <option value="desc">Descending</option>
    </select>

    <button type="button" class="reset-btn" @click="resetFilters">Reset Filters</button>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: 1rem;
}
select {
  padding: 0.4rem;
  border-radius: 4px;
  border: 1px solid #ccc;
}
.reset-btn {
  padding: 0.4rem 0.8rem;
  border-radius: 4px;
  border: 1px solid #ccc;
  background: white;
  cursor: pointer;
  font-size: 0.85rem;
  color: #555;
}
.reset-btn:hover {
  background: #f5f5f5;
}
</style>