/*
  D15 — conversation language default.

  `User.language` defaults to BILINGUAL, but a conversation defaulted to EN, so
  a bilingual student's tutor thread silently started English-only. Align the
  two: the default language of a new conversation is the account default.

  Existing rows are left alone — a stored language is a user choice, and
  rewriting history would override it.
*/

-- AlterTable
ALTER TABLE "Conversation" ALTER COLUMN "language" SET DEFAULT 'BILINGUAL';
