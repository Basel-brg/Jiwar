-- AlterEnum: unfilled pools past their deadline are now closed as EXPIRED.
ALTER TYPE "PoolStatus" ADD VALUE 'EXPIRED';

-- AlterTable: server-side session revocation counter (bumped on logout / password change).
ALTER TABLE "AccountUser" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
