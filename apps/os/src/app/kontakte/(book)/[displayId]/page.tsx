import { ContactPage } from '@/components/pages/contact'
import { getSession } from '@/lib/auth/get-session'
import { buildContactTimeline } from '@/lib/contacts/build-contact-timeline'
import { parseDisplayId } from '@/lib/contacts/parse-display-id'
import { listCompanies } from '@/lib/db/companies/list-companies'
import { getVisibleContact } from '@/lib/db/contacts/get-visible-contact'
import { listNotes } from '@/lib/db/notes/list-notes'
import { listTags } from '@/lib/db/tags/list-tags'
import { listContactTasks } from '@/lib/db/tasks/list-contact-tasks'
import { listMembers } from '@/lib/db/users/list-members'
import { toZonedDateKey } from '@/lib/iso-week/to-zoned-date-key'
import { refreshTasksFromLinear } from '@/lib/tasks/refresh-tasks-from-linear'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

export const metadata: Metadata = { title: 'Kontakt' }

export default async function Page({ params }: PageProps<'/kontakte/[displayId]'>) {
  const { displayId: raw } = await params
  const displayId = parseDisplayId(raw)
  if (displayId === null) notFound()

  const session = await getSession()
  if (!session) redirect('/login')

  const [contact, companies, tags, members] = await Promise.all([getVisibleContact(displayId), listCompanies(), listTags(), listMembers()])
  if (!contact) notFound()
  const [notes, cachedTasks] = await Promise.all([listNotes({ contactId: contact.id }), listContactTasks(contact.id)])
  // Until the Linear webhook exists, changes made in Linear are pulled in here (at most every five minutes per task).
  const tasks = (await refreshTasksFromLinear(cachedTasks)) ? await listContactTasks(contact.id) : cachedTasks
  const timeline = buildContactTimeline(contact, notes, tasks)

  return (
    <ContactPage
      contact={contact}
      companies={companies}
      tags={tags}
      timeline={timeline}
      tasks={tasks}
      members={members.map((member) => ({ id: member.id, name: member.name }))}
      currentUserId={session.user.id}
      today={toZonedDateKey(new Date())}
    />
  )
}
