# Security architecture

- Public author reads use `public_profiles`, which projects only public fields; the base `profiles` table is owner/admin scoped to protect email addresses.
- Client writes to documents, conversations, reports and comments use explicit column grants; computed values, certification and review identity must be controlled by the database.