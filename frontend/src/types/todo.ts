export type Status = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'ARCHIVED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';
export type RecurrenceType = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';

export interface TodoDependency {
  id: string;
  dependentTodoId: string;
  dependencyTodoId: string;
  dependencyTodo: {
    id: string;
    name: string;
    status: Status;
  };
}

export interface Todo {
  id: string;
  name: string;
  description: string | null;
  dueDate: string | null;
  status: Status;
  priority: Priority;
  recurrenceType: RecurrenceType | null;
  recurrenceInterval: number | null;
  recurrenceParentId: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
  dependsOn: TodoDependency[];
}

export interface TodoListResponse {
  data: Todo[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface TodoFilters {
  status?: Status;
  priority?: Priority;
  dependencyStatus?: 'blocked' | 'unblocked';
  sortBy?: 'dueDate' | 'priority' | 'status' | 'name';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface CreateTodoPayload {
  name: string;
  description?: string;
  dueDate?: string;
  priority?: Priority;
  recurrenceType?: RecurrenceType | null;
  recurrenceInterval?: number | null;
  dependsOnIds?: string[];
}

export interface UpdateTodoPayload {
  name?: string;
  description?: string;
  dueDate?: string;
  status?: Status;
  priority?: Priority;
  recurrenceType?: RecurrenceType | null;
  recurrenceInterval?: number | null;
  dependsOnIds?: string[];
}