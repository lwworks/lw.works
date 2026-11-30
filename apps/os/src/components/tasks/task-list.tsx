"use client"

import { toggleContactTaskAction } from "@/app/kontakte/actions"
import { ActorAvatar } from "@/components/activity/actor-avatar"
import type { TaskListItem } from "@/lib/db/tasks/list-contact-tasks"
import { formatDueDate } from "@/lib/tasks/format-due-date"
import { isTaskDone } from "@/lib/tasks/is-task-done"
import { isTaskOverdue } from "@/lib/tasks/is-task-overdue"
import { Checkbox } from "@lw/ui/components/checkbox"
import { toast } from "@lw/ui/components/sonner"
import { cn } from "@lw/ui/lib/utils"
import { ChevronDown, ChevronRight } from "@mynaui/icons-react"
import { useOptimistic, useState, useTransition } from "react"

/**
 * A contact's tasks in the sidebar: open ones first (checkbox, title linking to Linear, due date, assignee), done ones
 * collapsed below. Ticking off or reopening updates the issue in Linear and shows the change right away.
 */
export const TaskList = ({ tasks, today }: { tasks: TaskListItem[]; today: string }) => {
  const [optimisticDone, setOptimisticDone] = useOptimistic(new Map<string, boolean>(), (current, change: { id: string; done: boolean }) =>
    new Map(current).set(change.id, change.done),
  )
  const [, startTransition] = useTransition()
  const [showDone, setShowDone] = useState(false)

  const done = (task: TaskListItem) => optimisticDone.get(task.id) ?? isTaskDone(task.stateType)
  const toggle = (task: TaskListItem, next: boolean) =>
    startTransition(async () => {
      setOptimisticDone({ id: task.id, done: next })
      const result = await toggleContactTaskAction(task.id, next)
      if (!result.ok) toast.error(result.message)
    })

  // Keep a task in its group while its optimistic state flips, so it doesn't jump away under the cursor.
  const open = tasks.filter((task) => !isTaskDone(task.stateType)).sort(byDueDate)
  const closed = tasks.filter((task) => isTaskDone(task.stateType))

  if (tasks.length === 0) return <p className={cn("text-sm text-neutral-500")}>Keine Aufgaben</p>

  return (
    <div className={cn("flex flex-col gap-2.5")}>
      {open.length === 0 ? <p className={cn("text-sm text-neutral-500")}>Keine offenen Aufgaben</p> : null}
      {open.map((task) => (
        <TaskRow key={task.id} task={task} done={done(task)} today={today} onToggle={(next) => toggle(task, next)} />
      ))}
      {closed.length > 0 ? (
        <>
          <button type="button" onClick={() => setShowDone((value) => !value)} className={cn("flex items-center gap-1 self-start text-sm text-neutral-500 hover:text-black dark:hover:text-white")}>
            {showDone ? <ChevronDown strokeWidth={1.5} className={cn("size-4")} /> : <ChevronRight strokeWidth={1.5} className={cn("size-4")} />}
            {closed.length} erledigt
          </button>
          {showDone ? closed.map((task) => <TaskRow key={task.id} task={task} done={done(task)} today={today} onToggle={(next) => toggle(task, next)} />) : null}
        </>
      ) : null}
    </div>
  )
}

const byDueDate = (a: TaskListItem, b: TaskListItem) => (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31")

const TaskRow = ({ task, done, today, onToggle }: { task: TaskListItem; done: boolean; today: string; onToggle: (done: boolean) => void }) => {
  const struck = done && task.stateType !== "completed" && isTaskDone(task.stateType)
  const overdue = !done && isTaskOverdue(task, today)
  return (
    <div className={cn("flex items-start gap-2 text-sm")}>
      <span className={cn("flex h-5 shrink-0 items-center")}>
        <Checkbox checked={done} onCheckedChange={(checked) => onToggle(checked === true)} aria-label={done ? `${task.identifier} wieder öffnen` : `${task.identifier} erledigen`} />
      </span>
      <div className={cn("min-w-0 flex-1")}>
        <a
          href={task.url}
          target="_blank"
          rel="noopener noreferrer"
          className={cn("block font-medium text-black hover:underline dark:text-white", done && "text-neutral-500 dark:text-neutral-500", struck && "line-through")}
        >
          {task.title}
        </a>
        <div className={cn("mt-0.5 flex items-center gap-2 text-xs text-neutral-500")}>
          <span className={cn("font-mono")}>{task.identifier}</span>
          {task.dueDate ? <span className={cn(overdue && "text-destructive")}>{formatDueDate(task.dueDate, today)}</span> : null}
        </div>
      </div>
      {task.assignee ? <ActorAvatar name={task.assignee.name} image={task.assignee.image} className={cn("mt-0.5")} /> : null}
    </div>
  )
}
