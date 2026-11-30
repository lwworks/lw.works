# Aufgaben (OS → Linear)

Aufgaben werden im OS an einem Kontakt angelegt und landen als Issue in Linear. Linear bleibt die Quelle der Wahrheit. Das OS legt an, verknüpft, zeigt den Stand und kann abhaken bzw. wieder öffnen; alles Weitere (Status im Detail, Priorität, Labels, Kommentare) passiert in Linear.

Beispiel: Auf der Kontaktseite von Bernd Hillers „Aufgabe“ → Titel „Bernd Hillers anrufen“, Fällig 15.01.2027, Zuständig Lukas → Issue `CRM-42` in Linear, mit Link zurück zum Kontakt. Linear erinnert am Fälligkeitstag.

Erst einmal nur für Kontakte (CRM). Unternehmen und Projekte folgen mit derselben Struktur (`task.company_id` / `task.project_id`, wie bei `note`).

## Felder

| OS | Linear | Hinweis |
| --- | --- | --- |
| Titel (Pflicht) | `title` | Vorbelegt mit dem Namen des Kontakts, z. B. „Bernd Hillers: “ |
| Beschreibung (optional) | `description` (Markdown) | Einfaches Textfeld; Markdown wird unverändert an Linear gegeben (Linear rendert es) |
| Zuständig | `assigneeId` | Nur OS-Mitglieder (alle Zeilen in `user`), Standard: ich selbst. Zuordnung OS-Benutzer → Linear-Benutzer über die E-Mail |
| Fällig (optional) | `dueDate` (Datum ohne Uhrzeit) | Datepicker mit Schnellwahl: morgen, nächster Montag, 1. des nächsten Monats |
| – | `teamId` | Fest: Team **CRM** (eigenständiges Team, öffentlich, ID `1d867ae2-774f-4c94-857f-8ac206675872`), über `LINEAR_TASK_TEAM_ID` |
| – | `stateId` | Beim Anlegen „Todo“ (erster Status vom Typ `unstarted`), damit die Aufgabe nicht im Backlog landet |
| – | Attachment | Link auf `https://os.lw.works/kontakte/<displayId>`, Titel „Bernd Hillers“, Untertitel „Kontakt im OS“ |

Keine Priorität, keine Labels im OS. Vom Status kennt das OS nur offen / erledigt (siehe „Abhaken“).

## Abhaken

Checkbox vor jeder Aufgabe in der Sidebar, Server Action `toggleContactTaskAction` (`toggleContactTask` bekommt den gewünschten Zustand, ein Doppelklick dreht also nicht zurück):

- Abhaken → `issueUpdate` mit dem ersten Status vom Typ `completed` des Teams (CRM: „Done“).
- Wieder öffnen → erster Status vom Typ `unstarted` (CRM: „Todo“).
- Die Status-IDs werden zur Laufzeit über `team.states` nach Typ gesucht, nicht fest eingetragen. So übersteht es Umbenennungen in Linear. Kurz im Speicher cachen.
- Optimistisch im UI (`useOptimistic`), bei Fehler zurück und Toast. Danach `state_type` / `completed_at` in `task` setzen.
- Abhaken dürfen alle Mitglieder, die den Kontakt sehen; nicht nur Zuständige oder Ersteller.
- Ein in Linear auf „Canceled“ oder „Duplicate“ gesetztes Issue zählt im OS als erledigt (durchgestrichen statt Haken) und lässt sich im OS wieder öffnen.

## Anbindung an Linear

**Private OAuth-App „lw.works OS“** im Linear-Workspace (wie bei Atlas), Token über `client_credentials`, im Speicher gecacht (siehe `apps/automation/src/lib/linear-agent/post-activity.ts`). Scopes `read,write`.

Das CRM-Team ist ein eigenständiges, öffentliches Team ohne übergeordnetes Team. Die App kann dort ohne Teammitgliedschaft Issues anlegen; ein privates Team wäre nur für Mitglieder (und dem Team hinzugefügte Apps) erreichbar.

- Issues erscheinen in Linear als von der App erstellt. Mit `createAsUser` und `displayIconUrl` (nur für `actor=app`) steht dort trotzdem der Name des OS-Benutzers, der die Aufgabe angelegt hat.
- Alternative wäre OAuth pro Benutzer (wie Google Kontakte): echter Ersteller, aber ein eigener „Linear verbinden“-Flow, Token-Speicherung und Refresh. Für zwei Personen nicht nötig.
- Ein Personal-API-Key wäre am einfachsten, würde aber alles als Lukas anlegen. Nur als Notlösung für einen ersten Spike.

Env (`apps/os/.env.example`, `apps/os/turbo.json`, Vercel Production + Preview):

- `LINEAR_CLIENT_ID`, `LINEAR_CLIENT_SECRET`
- `LINEAR_TASK_TEAM_ID` (CRM: `1d867ae2-774f-4c94-857f-8ac206675872`)
- später `LINEAR_WEBHOOK_SECRET`

Der Linear-Aufruf läuft im OS und nicht in `apps/automation`: er braucht Login und OS-Daten (Kontakt, Benutzer).

## Datenmodell

Tabelle `task` (`apps/os/src/lib/db/schema/tasks.ts`, Migration `0012_tasks`). Das OS speichert eine Kopie der Linear-Daten, damit die Kontaktseite nicht bei jedem Aufruf Linear fragen muss.

- `id`, `linear_issue_id` (unique), `linear_identifier` (`CRM-42`), `linear_url`
- `title`, `due_date` (date), `assignee_user_id` → `user` (null, wenn in Linear jemand ohne OS-Konto zugewiesen ist)
- `state_type` (Linear-Typ: `backlog | unstarted | started | completed | canceled | duplicate`), `completed_at`
- `contact_id` / `company_id` / `project_id`: genau eins gesetzt (`CHECK num_nonnulls(...) = 1`), `ON DELETE CASCADE`. Anfangs wird nur `contact_id` benutzt.
- `completed_by_user_id` (nur wenn im OS abgehakt)
- `created_by_user_id`, `created_at`, `updated_at`, `synced_at`

Die Beschreibung wird nicht lokal gespeichert. Sie lebt in Linear.

Beim Löschen eines Kontakts (Soft Delete) bleiben die Issues in Linear unverändert; nur der Link zeigt dann ins Leere.

## Ablauf beim Anlegen

Server Action `createContactTaskAction` (`apps/os/src/app/kontakte/actions.ts`):

1. `requireUserId`, Kontakt über `getVisibleContact` prüfen (private Kontakte nur für ihren Ersteller).
2. Eingaben mit `parseTaskInput` prüfen (Titel 1–255 Zeichen, Beschreibung höchstens 10.000 Zeichen, Datum gültig, Zuständiger ist OS-Mitglied).
3. Linear-Benutzer-ID des Zuständigen über die E-Mail holen (`getLinearUserIdByEmail`, kurz gecacht). Gibt es keinen, Fehlermeldung statt stiller Zuweisung an niemanden.
4. `issueCreate` mit Titel, Markdown-Beschreibung, Team, Status „Todo“, Zuständigem, Fälligkeit, `createAsUser`.
5. `attachmentCreate` mit dem Link zum Kontakt. Schlägt das fehl, bleibt das Issue bestehen; nur protokollieren.
6. Zeile in `task` einfügen, `revalidatePath`.

Linear zuerst, dann die Datenbank: Scheitert Linear, bleibt im OS nichts Halbes zurück. Scheitert danach der Insert, gibt es ein Issue ohne OS-Zeile; der Webhook (Phase 2) legt sie über das Attachment nach.

## Stand zurück ins OS

**Phase 1:** Beim Laden der Kontaktseite die offenen Aufgaben des Kontakts mit einer GraphQL-Abfrage (`issues(filter: { id: { in: [...] } })`) aktualisieren, wenn `synced_at` älter als ein paar Minuten ist. Linear nicht erreichbar → gespeicherten Stand zeigen.

**Phase 2:** Linear-Webhook (Ressource `Issue`) an `POST /api/webhooks/linear` im OS. Signatur über den Rohbody prüfen (wie im Atlas-Relay), Titel, Fälligkeit, Zuständigen, Status übernehmen; gelöschte Issues entfernen. Danach ist das Nachladen auf der Kontaktseite nicht mehr nötig.

## UI

- **Kontaktseite**, rechte Sidebar unter den Eigenschaften: Abschnitt „Aufgaben“ mit den offenen Aufgaben (Checkbox, Titel, Fälligkeit, Avatar des Zuständigen, `CRM-42` als Link nach Linear). Überfällige Daten rot. Erledigte eingeklappt („3 erledigt“). Ein Plus-Button öffnet den Dialog.
- **Dialog „Neue Aufgabe“** (shadcn `Dialog`, `Field`, `Input`, `Select`/`Combobox`, `Calendar` in `Popover`, vorhandener `DatePicker` aus `components/molecules/date-picker.tsx`): Titel, Beschreibung, Zuständig, Fällig. ⌘/Strg+Enter legt an. Nach dem Anlegen ein Toast mit „In Linear öffnen“.
- **Timeline:** Eintrag „hat die Aufgabe CRM-42 angelegt“ mit Ersteller (`buildContactTimeline`). „hat CRM-42 erledigt“ mit Person, wenn im OS abgehakt (`completed_by_user_id`); über den Webhook in Phase 2 auch für Linear.
- Später: Dashboard-Kachel „Meine fälligen Aufgaben“ aus der `task`-Tabelle.

## Code

```
apps/os/src/lib/
├── linear/
│   ├── get-linear-token.ts            # client_credentials, im Speicher gecacht (30 Tage gültig)
│   ├── linear-graphql.ts              # fetch + Zod-Prüfung, Timeout 8 s, ein Retry bei 401
│   ├── linear-error.ts                # Fehler mit deutscher Meldung, ohne Secrets
│   ├── linear-issue-fields.ts         # Felder, die das OS cacht (+ Zod-Shape)
│   ├── get-linear-task-team-id.ts
│   ├── get-linear-user-id-by-email.ts
│   ├── get-linear-team-state-id.ts    # erster Status eines Typs, gecacht
│   ├── create-linear-issue.ts
│   ├── create-linear-attachment.ts
│   ├── set-linear-issue-state.ts
│   └── get-linear-issues.ts           # Stand mehrerer Issues (Phase 1)
├── tasks/
│   ├── add-contact-task.ts
│   ├── toggle-contact-task.ts
│   ├── refresh-tasks-from-linear.ts
│   ├── parse-task-input.ts            # (+ Test)
│   ├── is-task-done.ts / is-task-overdue.ts  # (+ Test)
│   ├── format-due-date.ts             # (+ Test)
│   ├── get-due-date-presets.ts        # (+ Test)
│   └── get-contact-url.ts             # immer https://os.lw.works/…
└── db/
    ├── tasks/insert-task.ts, list-contact-tasks.ts, get-visible-contact-task.ts, update-task-from-linear.ts
    └── users/list-members.ts, list-member-ids-by-email.ts
apps/os/src/components/tasks/
├── new-task-dialog.tsx
└── task-list.tsx
```

## Entschieden

- Team: **CRM** (eigenständig, öffentlich, ID bleibt gleich).
- Zuständige: nur OS-Mitglieder.
- Abhaken und wieder öffnen im OS: ja, von Anfang an.
