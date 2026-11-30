import 'server-only'

import { LinearError } from '@/lib/linear/linear-error'

/** The Linear team that holds the OS's tasks (`LINEAR_TASK_TEAM_ID`, the team "CRM"). */
export const getLinearTaskTeamId = () => {
  const teamId = process.env.LINEAR_TASK_TEAM_ID
  if (!teamId) throw new LinearError('LINEAR_TASK_TEAM_ID fehlt.')
  return teamId
}
