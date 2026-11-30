CREATE TABLE "task" (
	"id" text PRIMARY KEY NOT NULL,
	"linear_issue_id" text NOT NULL,
	"linear_identifier" text NOT NULL,
	"linear_url" text NOT NULL,
	"title" text NOT NULL,
	"due_date" date,
	"assignee_user_id" text,
	"state_type" text NOT NULL,
	"completed_at" timestamp with time zone,
	"completed_by_user_id" text,
	"contact_id" text,
	"company_id" text,
	"project_id" text,
	"created_by_user_id" text NOT NULL,
	"synced_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "task_linear_issue_id_unique" UNIQUE("linear_issue_id"),
	CONSTRAINT "task_single_owner" CHECK (num_nonnulls("task"."contact_id", "task"."company_id", "task"."project_id") = 1)
);
--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_assignee_user_id_user_id_fk" FOREIGN KEY ("assignee_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_completed_by_user_id_user_id_fk" FOREIGN KEY ("completed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_contact_id_contact_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contact"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_company_id_company_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."company"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "task_contact_idx" ON "task" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "task_company_idx" ON "task" USING btree ("company_id","created_at");--> statement-breakpoint
CREATE INDEX "task_project_idx" ON "task" USING btree ("project_id","created_at");--> statement-breakpoint
CREATE INDEX "task_assignee_idx" ON "task" USING btree ("assignee_user_id","due_date");