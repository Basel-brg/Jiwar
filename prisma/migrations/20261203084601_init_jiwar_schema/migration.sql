-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('SUPPLIER', 'ADMIN');

-- CreateEnum
CREATE TYPE "SupplierVerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "LegalDocumentType" AS ENUM ('COMMERCIAL_REGISTRY', 'OPERATING_LICENSE', 'TAX_ID');

-- CreateEnum
CREATE TYPE "PoolCategory" AS ENUM ('SOLAR', 'FUEL', 'GROCERIES', 'UNIVERSITY');

-- CreateEnum
CREATE TYPE "PoolStatus" AS ENUM ('OPEN', 'LOCKED', 'SHIPPING', 'DELIVERED');

-- CreateTable
CREATE TABLE "AccountUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "citiesCovered" TEXT[],
    "bio" TEXT NOT NULL,
    "verificationStatus" "SupplierVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LegalDocument" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "docType" "LegalDocumentType" NOT NULL,
    "title" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LegalDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierService" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "PoolCategory" NOT NULL,
    "unitLabel" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "basePriceCents" INTEGER NOT NULL,
    "maxUnits" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServicePriceTier" (
    "id" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "minUnits" INTEGER NOT NULL,
    "priceCents" INTEGER NOT NULL,

    CONSTRAINT "ServicePriceTier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pool" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "PoolCategory" NOT NULL,
    "unitLabel" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "neighborhood" TEXT NOT NULL,
    "normalizedLocationKey" TEXT NOT NULL,
    "pickupPoint" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "basePriceCents" INTEGER NOT NULL,
    "maxUnits" INTEGER NOT NULL,
    "claimedUnits" INTEGER NOT NULL DEFAULT 0,
    "status" "PoolStatus" NOT NULL DEFAULT 'OPEN',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pool_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceTier" (
    "id" TEXT NOT NULL,
    "poolId" TEXT NOT NULL,
    "minUnits" INTEGER NOT NULL,
    "priceCents" INTEGER NOT NULL,

    CONSTRAINT "PriceTier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Participation" (
    "id" TEXT NOT NULL,
    "poolId" TEXT NOT NULL,
    "neighborName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "units" INTEGER NOT NULL,
    "pickupCode" TEXT NOT NULL,
    "isPickedUp" BOOLEAN NOT NULL DEFAULT false,
    "pickedUpAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Participation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PoolStatusLog" (
    "id" TEXT NOT NULL,
    "poolId" TEXT NOT NULL,
    "fromStatus" "PoolStatus",
    "toStatus" "PoolStatus" NOT NULL,
    "note" TEXT NOT NULL,
    "actorRole" TEXT NOT NULL DEFAULT 'SYSTEM',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PoolStatusLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AccountUser_email_key" ON "AccountUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_userId_key" ON "Supplier"("userId");

-- CreateIndex
CREATE INDEX "Supplier_verificationStatus_idx" ON "Supplier"("verificationStatus");

-- CreateIndex
CREATE INDEX "LegalDocument_supplierId_idx" ON "LegalDocument"("supplierId");

-- CreateIndex
CREATE INDEX "SupplierService_supplierId_isActive_idx" ON "SupplierService"("supplierId", "isActive");

-- CreateIndex
CREATE INDEX "SupplierService_category_isActive_idx" ON "SupplierService"("category", "isActive");

-- CreateIndex
CREATE INDEX "ServicePriceTier_serviceId_idx" ON "ServicePriceTier"("serviceId");

-- CreateIndex
CREATE UNIQUE INDEX "ServicePriceTier_serviceId_minUnits_key" ON "ServicePriceTier"("serviceId", "minUnits");

-- CreateIndex
CREATE UNIQUE INDEX "Pool_slug_key" ON "Pool"("slug");

-- CreateIndex
CREATE INDEX "Pool_normalizedLocationKey_status_idx" ON "Pool"("normalizedLocationKey", "status");

-- CreateIndex
CREATE INDEX "Pool_city_category_status_idx" ON "Pool"("city", "category", "status");

-- CreateIndex
CREATE INDEX "Pool_supplierId_status_idx" ON "Pool"("supplierId", "status");

-- CreateIndex
CREATE INDEX "Pool_serviceId_status_idx" ON "Pool"("serviceId", "status");

-- CreateIndex
CREATE INDEX "PriceTier_poolId_idx" ON "PriceTier"("poolId");

-- CreateIndex
CREATE UNIQUE INDEX "PriceTier_poolId_minUnits_key" ON "PriceTier"("poolId", "minUnits");

-- CreateIndex
CREATE UNIQUE INDEX "Participation_pickupCode_key" ON "Participation"("pickupCode");

-- CreateIndex
CREATE INDEX "Participation_poolId_createdAt_idx" ON "Participation"("poolId", "createdAt");

-- CreateIndex
CREATE INDEX "PoolStatusLog_poolId_createdAt_idx" ON "PoolStatusLog"("poolId", "createdAt");

-- AddForeignKey
ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AccountUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LegalDocument" ADD CONSTRAINT "LegalDocument_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierService" ADD CONSTRAINT "SupplierService_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServicePriceTier" ADD CONSTRAINT "ServicePriceTier_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "SupplierService"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pool" ADD CONSTRAINT "Pool_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "SupplierService"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pool" ADD CONSTRAINT "Pool_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceTier" ADD CONSTRAINT "PriceTier_poolId_fkey" FOREIGN KEY ("poolId") REFERENCES "Pool"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Participation" ADD CONSTRAINT "Participation_poolId_fkey" FOREIGN KEY ("poolId") REFERENCES "Pool"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PoolStatusLog" ADD CONSTRAINT "PoolStatusLog_poolId_fkey" FOREIGN KEY ("poolId") REFERENCES "Pool"("id") ON DELETE CASCADE ON UPDATE CASCADE;
