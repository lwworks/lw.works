'use server'

import { readBusinessCard } from '@/lib/business-card/read-business-card'
import { addNewTagToContact } from '@/lib/contacts/add-new-tag-to-contact'
import { createContact } from '@/lib/contacts/create-contact'
import { deleteContact } from '@/lib/contacts/delete-contact'
import { saveContact } from '@/lib/contacts/save-contact'
import { setContactPrivacy } from '@/lib/contacts/set-contact-privacy'
import { setContactTags } from '@/lib/contacts/set-contact-tags'
import { addContactNote } from '@/lib/notes/add-contact-note'
import { addContactTask } from '@/lib/tasks/add-contact-task'
import { toggleContactTask } from '@/lib/tasks/toggle-contact-task'
import { createTag } from '@/lib/tags/create-tag'
import { removeTag } from '@/lib/tags/remove-tag'
import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'

type FormActionState = { ok: true } | { ok: false; message: string } | null

export async function createContactAction(_prev: FormActionState, formData: FormData) {
  const result = await createContact(formData)
  if (!result.ok) return result
  refresh()
  redirect(`/kontakte/${result.displayId}`)
}

export async function saveContactAction(displayId: number, _prev: FormActionState, formData: FormData) {
  const result = await saveContact(displayId, formData)
  if (!result.ok) return result
  refresh()
  return { ok: true as const }
}

export async function deleteContactAction(displayId: number) {
  const result = await deleteContact(displayId)
  if (!result.ok) return result
  refresh()
  redirect('/kontakte')
}

export async function setContactPrivacyAction(displayId: number, isPrivate: boolean) {
  const result = await setContactPrivacy(displayId, isPrivate)
  if (!result.ok) return result
  refresh()
  return { ok: true as const }
}

export async function setContactTagsAction(displayId: number, tagIds: string[]) {
  const result = await setContactTags(displayId, tagIds)
  if (!result.ok) return result
  refresh()
  return { ok: true as const }
}

export async function addNewTagToContactAction(displayId: number, name: string, color: string) {
  const result = await addNewTagToContact(displayId, name, color)
  if (!result.ok) return result
  refresh()
  return { ok: true as const }
}

export async function createTagAction(_prev: FormActionState, formData: FormData) {
  const result = await createTag(formData)
  if (!result.ok) return result
  refresh()
  return null
}

/** Creates a tag from the picker and returns its id, so a form can select it before saving. */
export async function createPickedTagAction(name: string, color: string) {
  const formData = new FormData()
  formData.set('name', name)
  formData.set('color', color)
  const result = await createTag(formData)
  if (!result.ok) return result
  refresh()
  return { ok: true as const, id: result.id }
}

export async function removeTagAction(id: string) {
  const result = await removeTag(id)
  if (!result.ok) return result
  refresh()
  return { ok: true as const }
}

/** `doc` is the editor's JSON; `addContactNote` validates it. */
export async function addContactNoteAction(displayId: number, doc: unknown) {
  const result = await addContactNote(displayId, doc)
  if (!result.ok) return result
  refresh()
  return { ok: true as const }
}

export async function readBusinessCardAction(formData: FormData) {
  return readBusinessCard(formData)
}

/** Creates the task as a Linear issue; returns its identifier and URL for the toast. */
export async function addContactTaskAction(displayId: number, formData: FormData) {
  const result = await addContactTask(displayId, formData)
  if (!result.ok) return result
  refresh()
  return result
}

export async function toggleContactTaskAction(id: string, done: boolean) {
  const result = await toggleContactTask(id, done)
  if (!result.ok) return result
  refresh()
  return { ok: true as const }
}
