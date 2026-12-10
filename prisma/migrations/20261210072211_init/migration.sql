-- CreateTable
CREATE TABLE "Org" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "User" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "team" TEXT NOT NULL,
    "orgId" INTEGER,
    "partnerId" INTEGER,
    CONSTRAINT "User_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Org" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "User_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Partner" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "bizNo" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Project" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "bm" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "orgId" INTEGER NOT NULL,
    "dept" TEXT NOT NULL,
    "pmId" INTEGER NOT NULL,
    "salesDept" TEXT NOT NULL,
    "salesRep" TEXT NOT NULL,
    "startDate" TEXT NOT NULL,
    "endDate" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "pimsRate" INTEGER NOT NULL,
    "isQualityTarget" TEXT NOT NULL DEFAULT 'N',
    "isRiskTarget" TEXT NOT NULL DEFAULT 'Y',
    "highRisk" TEXT,
    "highRiskWork" TEXT NOT NULL DEFAULT '',
    "workers" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TEXT NOT NULL,
    "createdBy" TEXT NOT NULL,
    "updatedAt" TEXT NOT NULL,
    "updatedBy" TEXT NOT NULL,
    CONSTRAINT "Project_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Project_pmId_fkey" FOREIGN KEY ("pmId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Site" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "contractStart" TEXT NOT NULL,
    "contractEnd" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" TEXT NOT NULL,
    CONSTRAINT "Site_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WorkTask" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER NOT NULL,
    "siteId" INTEGER NOT NULL,
    "taskName" TEXT NOT NULL,
    "commonWork" TEXT NOT NULL,
    "agent" TEXT NOT NULL,
    "workers" INTEGER NOT NULL,
    "contractStart" TEXT NOT NULL,
    "contractEnd" TEXT NOT NULL,
    "partners" TEXT NOT NULL,
    "createdAt" TEXT NOT NULL,
    "createdBy" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "ProcessCode" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER NOT NULL,
    "major" TEXT NOT NULL,
    "minor" TEXT NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "OcrData" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER NOT NULL,
    "siteId" INTEGER NOT NULL,
    "taskName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "data" TEXT NOT NULL,
    "createdAt" TEXT NOT NULL,
    "createdBy" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "RiskAssessment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "projectId" INTEGER NOT NULL,
    "partnerId" INTEGER,
    "round" INTEGER NOT NULL DEFAULT 1,
    "writeStatus" TEXT NOT NULL,
    "approvalStatus" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "RiskMeeting" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER NOT NULL,
    "round" INTEGER NOT NULL,
    "writer" TEXT NOT NULL,
    "writtenAt" TEXT NOT NULL,
    "writeStatus" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "DailySafetyReport" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER NOT NULL,
    "siteId" INTEGER NOT NULL,
    "partnerId" INTEGER NOT NULL,
    "writer" TEXT NOT NULL,
    "workDate" TEXT NOT NULL,
    "hasWork" TEXT NOT NULL,
    "written" TEXT NOT NULL DEFAULT 'N',
    "writeStatus" TEXT NOT NULL,
    "approvalStatus" TEXT
);

-- CreateTable
CREATE TABLE "SafetyEducation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER NOT NULL,
    "siteId" INTEGER NOT NULL,
    "partnerId" INTEGER NOT NULL,
    "eduType" TEXT NOT NULL,
    "specialWork" TEXT NOT NULL DEFAULT '',
    "eduDate" TEXT NOT NULL,
    "startTime" TEXT NOT NULL DEFAULT '09:00',
    "endTime" TEXT NOT NULL DEFAULT '10:00',
    "educator" TEXT NOT NULL DEFAULT '',
    "targetCount" INTEGER NOT NULL DEFAULT 0,
    "attendCount" INTEGER NOT NULL DEFAULT 0,
    "mainContent" TEXT NOT NULL DEFAULT '',
    "extraContent" TEXT NOT NULL DEFAULT '',
    "etc" TEXT NOT NULL DEFAULT '',
    "writeStatus" TEXT NOT NULL,
    "approvalStatus" TEXT,
    "createdAt" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "WorkPermit" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER NOT NULL,
    "partnerId" INTEGER NOT NULL,
    "workType" TEXT NOT NULL,
    "workDate" TEXT NOT NULL,
    "place" TEXT NOT NULL,
    "writeStatus" TEXT NOT NULL,
    "approvalStatus" TEXT
);

-- CreateTable
CREATE TABLE "BoardPost" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "boardCode" TEXT NOT NULL,
    "projectId" INTEGER,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "teamName" TEXT NOT NULL,
    "createdAt" TEXT NOT NULL,
    "answer" TEXT,
    "answeredAt" TEXT,
    "answeredBy" TEXT
);

-- CreateTable
CREATE TABLE "WorkSupportCheck" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER NOT NULL,
    "inspector1" TEXT NOT NULL,
    "inspector2" TEXT NOT NULL,
    "confirmer" TEXT NOT NULL,
    "checkDate" TEXT NOT NULL,
    "confirmDate" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL,
    "confirmStatus" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "SafetyVoice" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER,
    "siteId" INTEGER,
    "location" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "stopWork" TEXT NOT NULL,
    "reportedAt" TEXT NOT NULL,
    "reporter" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "pmName" TEXT NOT NULL DEFAULT '',
    "actionStatus" TEXT NOT NULL DEFAULT ''
);

-- CreateTable
CREATE TABLE "QualitySubject" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER NOT NULL,
    "partnerId" INTEGER NOT NULL,
    "contractNo" TEXT NOT NULL,
    "contractName" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "QualityEvaluation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "projectId" INTEGER NOT NULL,
    "partnerId" INTEGER NOT NULL,
    "field" TEXT NOT NULL,
    "inspector" TEXT NOT NULL,
    "inspectedAt" TEXT NOT NULL,
    "inspectee" TEXT NOT NULL,
    "inspecteeConfirmedAt" TEXT NOT NULL DEFAULT '',
    "confirmer" TEXT NOT NULL,
    "confirmerConfirmedAt" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Attachment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ownerType" TEXT NOT NULL,
    "ownerId" INTEGER NOT NULL,
    "field" TEXT NOT NULL DEFAULT 'file',
    "fileName" TEXT NOT NULL,
    "storedName" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Org_name_key" ON "Org"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Project_code_key" ON "Project"("code");
