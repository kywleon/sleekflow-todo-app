import { defineStore } from 'pinia';
import { ref } from 'vue';
import client from '../api/client';

interface User {
  id: string;
  email: string;
  name: string | null;
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('token'));
  const user = ref<User | null>(JSON.parse(localStorage.getItem('user') || 'null'));
  const error = ref<string | null>(null);

  async function login(email: string, password: string) {
    error.value = null;
    try {
      const res = await client.post('/auth/login', { email, password });
      token.value = res.data.token;
      user.value = res.data.user;
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      return true;
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Login failed';
      return false;
    }
  }

  async function register(email: string, password: string, name: string) {
    error.value = null;
    try {
      const res = await client.post('/auth/register', { email, password, name });
      token.value = res.data.token;
      user.value = res.data.user;
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      return true;
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Registration failed';
      return false;
    }
  }

  function logout() {
    token.value = null;
    user.value = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  return { token, user, error, login, register, logout };
});