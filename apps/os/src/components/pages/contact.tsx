import { ContactDetails } from "@/components/contacts/contact-details"
import type { TimelineItem } from "@/lib/contacts/build-contact-timeline"
import type { TaskAssigneeOption } from "@/components/tasks/new-task-dialog"
import type { TaskListItem } from "@/lib/db/tasks/list-contact-tasks"
import type { CompanyListItem } from "@/lib/db/companies/list-companies"
import type { ContactDetail } from "@/lib/db/contacts/get-visible-contact"
import type { TagListItem } from "@/lib/db/tags/list-tags"
import { Layout } from "../molecules/layout"

export const ContactPage = ({
  contact,
  companies,
  tags,
  timeline,
  tasks,
  members,
  currentUserId,
  today,
}: {
  contact: ContactDetail
  companies: CompanyListItem[]
  tags: TagListItem[]
  timeline: TimelineItem[]
  tasks: TaskListItem[]
  members: TaskAssigneeOption[]
  currentUserId: string
  today: string
}) => {
  return (
    <Layout>
      <ContactDetails contact={contact} companies={companies} tags={tags} timeline={timeline} tasks={tasks} members={members} currentUserId={currentUserId} today={today} />
    </Layout>
  )
}
