import type { LinearStateType } from '@/lib/db/schema/tasks'

/** Completed, canceled and duplicate issues are done; everything else is open. */
export const isTaskDone = (stateType: LinearStateType) => stateType === 'completed' || stateType === 'canceled' || stateType === 'duplicate'
