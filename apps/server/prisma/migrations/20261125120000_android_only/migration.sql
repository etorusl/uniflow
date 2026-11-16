BEGIN;

-- Only obsolete subscriptions and their dependent delivery jobs are discarded.
-- Inbox notices, Android registrations and all account sessions stay intact.
LOCK TABLE "push_subscriptions" IN ACCESS EXCLUSIVE MODE;
DELETE FROM "push_subscriptions" WHERE "transport" <> 'ANDROID';

CREATE TYPE "PushTransport_android" AS ENUM ('ANDROID');
ALTER TABLE "push_subscriptions"
    ALTER COLUMN "transport" TYPE "PushTransport_android"
        USING ("transport"::text::"PushTransport_android"),
    DROP COLUMN IF EXISTS "p256dh",
    DROP COLUMN IF EXISTS "authSecret";
DROP TYPE "PushTransport";
ALTER TYPE "PushTransport_android" RENAME TO "PushTransport";

COMMIT;
