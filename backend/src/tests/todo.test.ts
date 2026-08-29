import request from 'supertest';
import app from '../app';
import { cleanDatabase, disconnectDatabase } from './setup';

let token: string;

async function registerAndLogin() {
  const res = await request(app).post('/api/auth/register').send({
    email: 'todotest@example.com',
    password: '123456',
    name: 'Todo Tester',
  });
  return res.body.token;
}

beforeEach(async () => {
  await cleanDatabase();
  token = await registerAndLogin();
});

afterAll(async () => {
  await disconnectDatabase();
});

describe('POST /api/todos', () => {
  it('should create a todo', async () => {
    const res = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Write code', priority: 'HIGH' });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Write code');
    expect(res.body.status).toBe('NOT_STARTED');
  });

  it('should reject creation without auth token', async () => {
    const res = await request(app).post('/api/todos').send({ name: 'No auth' });
    expect(res.status).toBe(401);
  });

  it('should reject creation without a name', async () => {
    const res = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ description: 'Missing name' });

    expect(res.status).toBe(400);
  });

  it('should create a todo with dependencies', async () => {
    const dep = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Dependency task' });

    const res = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Dependent task', dependsOnIds: [dep.body.id] });

    expect(res.status).toBe(201);
    expect(res.body.dependsOn).toHaveLength(1);
    expect(res.body.dependsOn[0].dependencyTodoId).toBe(dep.body.id);
  });
});

describe('GET /api/todos', () => {
  it('should list only the authenticated user\'s todos', async () => {
    await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ name: 'Task A' });
    await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ name: 'Task B' });

    const res = await request(app).get('/api/todos').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });

  it('should filter by status', async () => {
    const t1 = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Task A' });
    await request(app)
      .patch(`/api/todos/${t1.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });
    await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ name: 'Task B' });

    const res = await request(app)
      .get('/api/todos?status=COMPLETED')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe('Task A');
  });

  it('should sort by name ascending', async () => {
    await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ name: 'Zebra' });
    await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ name: 'Apple' });

    const res = await request(app)
      .get('/api/todos?sortBy=name&sortOrder=asc')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.data[0].name).toBe('Apple');
    expect(res.body.data[1].name).toBe('Zebra');
  });
});

describe('PATCH /api/todos/:id - dependency blocking', () => {
  it('should block moving to IN_PROGRESS when dependencies are unfinished', async () => {
    const dep = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Dependency task' });

    const main = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Main task', dependsOnIds: [dep.body.id] });

    const res = await request(app)
      .patch(`/api/todos/${main.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'IN_PROGRESS' });

    expect(res.status).toBe(409);
    expect(res.body.blockedBy).toHaveLength(1);
  });

  it('should allow moving to IN_PROGRESS once dependencies are completed', async () => {
    const dep = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Dependency task' });

    const main = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Main task', dependsOnIds: [dep.body.id] });

    await request(app)
      .patch(`/api/todos/${dep.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });

    const res = await request(app)
      .patch(`/api/todos/${main.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'IN_PROGRESS' });

    expect(res.status).toBe(200);
    expect(res.body.todo.status).toBe('IN_PROGRESS');
  });
});

describe('PATCH /api/todos/:id - recurring tasks', () => {
  it('should auto-generate the next occurrence when a recurring todo is completed', async () => {
    const created = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Weekly report',
        dueDate: '2026-08-10T00:00:00.000Z',
        recurrenceType: 'WEEKLY',
      });

    const res = await request(app)
      .patch(`/api/todos/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });

    expect(res.status).toBe(200);
    expect(res.body.todo.status).toBe('COMPLETED');
    expect(res.body.newRecurringTodo).not.toBeNull();
    expect(res.body.newRecurringTodo.status).toBe('NOT_STARTED');
    expect(new Date(res.body.newRecurringTodo.dueDate).toISOString()).toBe('2026-08-17T00:00:00.000Z');
    expect(res.body.newRecurringTodo.recurrenceParentId).toBe(created.body.id);
  });

  it('should not generate a new occurrence for non-recurring todos', async () => {
    const created = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'One-off task' });

    const res = await request(app)
      .patch(`/api/todos/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });

    expect(res.body.newRecurringTodo).toBeNull();
  });

  it('should handle month-end edge cases correctly (Jan 31 -> Feb 28)', async () => {
    const created = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Month-end recurring task',
        dueDate: '2027-01-31T00:00:00.000Z',
        recurrenceType: 'MONTHLY',
      });

    const res = await request(app)
      .patch(`/api/todos/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });

    expect(res.status).toBe(200);
    const nextDueDate = new Date(res.body.newRecurringTodo.dueDate);
    expect(nextDueDate.getUTCMonth()).toBe(1); // February (0-indexed)
    expect(nextDueDate.getUTCDate()).toBe(28); // Feb 2027 has 28 days
  });
});

describe('GET /api/todos - dependencyStatus filter', () => {
  it('should treat a todo with no dependencies as unblocked', async () => {
    await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Standalone task' });

    const res = await request(app)
      .get('/api/todos?dependencyStatus=unblocked')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe('Standalone task');
  });

  it('should treat a todo with an incomplete dependency as blocked', async () => {
    const dep = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Unfinished dependency' });

    await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Blocked task', dependsOnIds: [dep.body.id] });

    const blockedRes = await request(app)
      .get('/api/todos?dependencyStatus=blocked')
      .set('Authorization', `Bearer ${token}`);

    // dep itself has no dependencies (unblocked), and "Blocked task" depends on it (blocked)
    expect(blockedRes.status).toBe(200);
    expect(blockedRes.body.data).toHaveLength(1);
    expect(blockedRes.body.data[0].name).toBe('Blocked task');
  });

  it('should treat a todo as unblocked once all its dependencies are completed', async () => {
    const dep = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Dependency task' });

    const main = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Now unblocked task', dependsOnIds: [dep.body.id] });

    await request(app)
      .patch(`/api/todos/${dep.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });

    const unblockedRes = await request(app)
      .get('/api/todos?dependencyStatus=unblocked')
      .set('Authorization', `Bearer ${token}`);

    const names = unblockedRes.body.data.map((t: { name: string }) => t.name);
    expect(names).toContain('Now unblocked task');
    expect(names).toContain('Dependency task'); // dep itself has no dependencies, always unblocked
  });

  it('should require ALL dependencies to be completed to count as unblocked', async () => {
    const dep1 = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Dep 1' });

    const dep2 = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Dep 2' });

    const main = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Multi-dep task', dependsOnIds: [dep1.body.id, dep2.body.id] });

    // Only complete one of the two dependencies
    await request(app)
      .patch(`/api/todos/${dep1.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'COMPLETED' });

    const blockedRes = await request(app)
      .get('/api/todos?dependencyStatus=blocked')
      .set('Authorization', `Bearer ${token}`);

    const names = blockedRes.body.data.map((t: { name: string }) => t.name);
    expect(names).toContain('Multi-dep task');
  });
});

describe('DELETE /api/todos/:id', () => {
  it('should soft delete a todo with no dependents', async () => {
    const created = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'To delete' });

    const res = await request(app)
      .delete(`/api/todos/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(204);

    const getRes = await request(app)
      .get(`/api/todos/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(404);
  });

  it('should block deletion when other todos depend on it', async () => {
    const dep = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Dependency task' });

    await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Dependent task', dependsOnIds: [dep.body.id] });

    const res = await request(app)
      .delete(`/api/todos/${dep.body.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(409);
    expect(res.body.dependents).toHaveLength(1);
  });
});

describe('PATCH /api/todos/:id - circular dependency prevention', () => {
  it('should reject a todo depending on itself', async () => {
    const a = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Task A' });

    const res = await request(app)
      .patch(`/api/todos/${a.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ dependsOnIds: [a.body.id] });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/cannot depend on itself/i);
  });

  it('should reject a direct circular dependency (A depends on B, then B depends on A)', async () => {
    const a = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Task A' });

    const b = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Task B', dependsOnIds: [a.body.id] });

    // Now try to make A depend on B, which would create A -> B -> A
    const res = await request(app)
      .patch(`/api/todos/${a.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ dependsOnIds: [b.body.id] });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/circular/i);
  });

  it('should reject an indirect circular dependency (A -> B -> C -> A)', async () => {
    const a = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Task A' });

    const b = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Task B', dependsOnIds: [a.body.id] });

    const c = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Task C', dependsOnIds: [b.body.id] });

    // Now try to make A depend on C, which would create A -> C -> B -> A
    const res = await request(app)
      .patch(`/api/todos/${a.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ dependsOnIds: [c.body.id] });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/circular/i);
  });

  it('should allow a valid non-circular dependency chain', async () => {
    const a = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Task A' });

    const b = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Task B', dependsOnIds: [a.body.id] });

    // C depends on B, which is a valid chain: A <- B <- C, no cycle
    const res = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Task C', dependsOnIds: [b.body.id] });

    expect(res.status).toBe(201);
    expect(res.body.dependsOn).toHaveLength(1);
  });
});