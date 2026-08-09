<script setup lang="ts">
import { useRouter } from 'vue-router';

const router = useRouter();

function goHome() {
  router.push('/todos');
}
</script>

<template>
  <div class="not-found">
    <h1>404</h1>
    <p>This page doesn't exist.</p>
    <button @click="goHome">Back to My Todos</button>
  </div>
</template>

<style scoped>
.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  gap: 1rem;
  color: #444;
}
h1 {
  font-size: 4rem;
  margin: 0;
  color: #ccc;
}
button {
  padding: 0.6rem 1.2rem;
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
}
</style>