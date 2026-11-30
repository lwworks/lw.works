import type { LinearStateType } from '@/lib/db/schema/tasks'
import { isTaskDone } from '@/lib/tasks/is-task-done'

/** An open task whose due date (`YYYY-MM-DD`) is before `today` (`YYYY-MM-DD`, Europe/Berlin). */
export const isTaskOverdue = (task: { dueDate: string | null; stateType: LinearStateType }, today: string) =>
  task.dueDate !== null && !isTaskDone(task.stateType) && task.dueDate < today
