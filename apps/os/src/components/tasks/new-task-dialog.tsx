"use client"

import { addContactTaskAction } from "@/app/kontakte/actions"
import { DatePicker } from "@/components/molecules/date-picker"
import { getDueDatePresets } from "@/lib/tasks/get-due-date-presets"
import { Button } from "@lw/ui/components/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@lw/ui/components/dialog"
import { Input } from "@lw/ui/components/input"
import { Label } from "@lw/ui/components/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@lw/ui/components/select"
import { toast } from "@lw/ui/components/sonner"
import { Textarea } from "@lw/ui/components/textarea"
import { cn } from "@lw/ui/lib/utils"
import { Plus } from "@mynaui/icons-react"
import { useRef, useState, useTransition, type ReactNode } from "react"

export type TaskAssigneeOption = { id: string; name: string }

/**
 * "Neue Aufgabe" on a contact: title, description (Markdown), assignee and due date. Creates the task as an issue in
 * Linear's CRM team. ⌘/Ctrl+Enter submits.
 */
export const NewTaskDialog = ({
  displayId,
  contactName,
  members,
  currentUserId,
  today,
}: {
  displayId: number
  contactName: string
  members: TaskAssigneeOption[]
  currentUserId: string
  /** `YYYY-MM-DD` in Europe/Berlin, for the due date quick picks. */
  today: string
}) => {
  const [open, setOpen] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [dueDate, setDueDate] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)

  const submit = (formData: FormData) =>
    startTransition(async () => {
      const result = await addContactTaskAction(displayId, formData)
      if (!result.ok) {
        setError(result.message)
        return
      }
      setOpen(false)
      toast.success(`Aufgabe ${result.identifier} in Linear angelegt.`, {
        action: { label: "Öffnen", onClick: () => window.open(result.url, "_blank", "noopener,noreferrer") },
      })
    })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setFormKey((key) => key + 1)
          setDueDate(null)
          setError(null)
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Neue Aufgabe">
          <Plus strokeWidth={1.5} className={cn("size-4")} />
        </Button>
      </DialogTrigger>
      <DialogContent className={cn("sm:max-w-lg")}>
        <DialogHeader>
          <DialogTitle>Neue Aufgabe</DialogTitle>
          <DialogDescription>Wird in Linear im Team CRM angelegt und mit {contactName} verknüpft.</DialogDescription>
        </DialogHeader>
        <form
          key={formKey}
          ref={formRef}
          action={submit}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault()
              formRef.current?.requestSubmit()
            }
          }}
          className={cn("flex flex-col gap-4")}
        >
          <FormField label="Titel" htmlFor="task-title">
            <Input id="task-title" name="title" required maxLength={255} defaultValue={`${contactName}: `} autoFocus onFocus={(event) => event.currentTarget.setSelectionRange(event.currentTarget.value.length, event.currentTarget.value.length)} />
          </FormField>
          <FormField label="Beschreibung" htmlFor="task-description">
            <Textarea id="task-description" name="description" maxLength={10_000} placeholder="Optional, Markdown wie in Linear" className={cn("min-h-20")} />
          </FormField>
          <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2")}>
            <FormField label="Zuständig" htmlFor="task-assignee">
              <Select name="assigneeUserId" defaultValue={currentUserId} required>
                <SelectTrigger id="task-assignee" className={cn("w-full")}>
                  <SelectValue placeholder="Person wählen" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Fällig" htmlFor="task-due">
              <DatePicker id="task-due" name="dueDate" value={dueDate} onValueChange={setDueDate} placeholder="Kein Datum" disabled={{ before: new Date(`${today}T00:00:00`) }} />
            </FormField>
          </div>
          <div className={cn("-mt-2 flex flex-wrap justify-end gap-1")}>
            {getDueDatePresets(today).map((preset) => (
              <Button key={preset.label} type="button" variant={dueDate === preset.value ? "secondary" : "ghost"} size="xs" onClick={() => setDueDate(preset.value)}>
                {preset.label}
              </Button>
            ))}
          </div>
          {error ? <p className={cn("text-sm text-destructive")}>{error}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Legt an …" : "In Linear anlegen"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const FormField = ({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) => (
  <div className={cn("flex flex-col gap-2")}>
    <Label htmlFor={htmlFor}>{label}</Label>
    {children}
  </div>
)
