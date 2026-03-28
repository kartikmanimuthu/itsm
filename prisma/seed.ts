import { PrismaClient, Role, Priority, TicketStatus, Impact, Urgency, AssetType, AssetStatus, ChangeType, ChangeStatus, KbArticleStatus, ProblemStatus } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import "dotenv/config";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter } as any);

async function main() {
  console.log("🌱 Seeding database...");

  // Create demo tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: "demo" },
    update: {},
    create: {
      name: "Acme Corp IT",
      slug: "demo",
      plan: "enterprise",
    },
  });
  console.log(`✅ Tenant: ${tenant.name} (${tenant.slug})`);

  // Create users
  const passwordHash = await bcrypt.hash("password123", 10);

  const admin = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: "admin@demo.com" } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "Alice Admin",
      email: "admin@demo.com",
      passwordHash,
      role: Role.IT_ADMIN,
    },
  });

  const tech = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: "tech@demo.com" } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "Bob Technician",
      email: "tech@demo.com",
      passwordHash,
      role: Role.IT_TECHNICIAN,
    },
  });

  const endUser = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: "user@demo.com" } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "Carol User",
      email: "user@demo.com",
      passwordHash,
      role: Role.END_USER,
    },
  });
  console.log(`✅ Users: ${admin.email}, ${tech.email}, ${endUser.email}`);

  // Create categories
  const [hwCat, swCat, networkCat] = await Promise.all([
    prisma.category.upsert({
      where: { id: "cat-hardware" },
      update: {},
      create: { id: "cat-hardware", tenantId: tenant.id, name: "Hardware" },
    }),
    prisma.category.upsert({
      where: { id: "cat-software" },
      update: {},
      create: { id: "cat-software", tenantId: tenant.id, name: "Software" },
    }),
    prisma.category.upsert({
      where: { id: "cat-network" },
      update: {},
      create: { id: "cat-network", tenantId: tenant.id, name: "Network" },
    }),
  ]);

  // Create SLA policies
  const slaHigh = await prisma.slaPolicy.upsert({
    where: { id: "sla-high" },
    update: {},
    create: {
      id: "sla-high",
      tenantId: tenant.id,
      name: "High Priority SLA",
      priority: Priority.HIGH,
      responseMinutes: 60,
      resolutionMinutes: 240,
    },
  });

  const slaMedium = await prisma.slaPolicy.upsert({
    where: { id: "sla-medium" },
    update: {},
    create: {
      id: "sla-medium",
      tenantId: tenant.id,
      name: "Standard SLA",
      priority: Priority.MEDIUM,
      responseMinutes: 240,
      resolutionMinutes: 1440,
    },
  });
  console.log("✅ SLA policies created");

  // Create team
  const team = await prisma.team.upsert({
    where: { tenantId_name: { tenantId: tenant.id, name: "IT Support" } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "IT Support",
      members: {
        create: [{ userId: tech.id }],
      },
    },
  });

  // Create sample tickets
  const ticketData = [
    { title: "Laptop won't boot after Windows update", priority: Priority.HIGH, status: TicketStatus.OPEN, categoryId: hwCat.id, slaPolicyId: slaHigh.id },
    { title: "VPN connection dropping every 30 minutes", priority: Priority.CRITICAL, status: TicketStatus.IN_PROGRESS, categoryId: networkCat.id, slaPolicyId: slaHigh.id, slaBreached: true },
    { title: "Microsoft Teams not launching on macOS", priority: Priority.MEDIUM, status: TicketStatus.OPEN, categoryId: swCat.id, slaPolicyId: slaMedium.id },
    { title: "Request for Adobe Creative Cloud license", priority: Priority.LOW, status: TicketStatus.PENDING, categoryId: swCat.id },
    { title: "Printer on 3rd floor offline", priority: Priority.MEDIUM, status: TicketStatus.RESOLVED, categoryId: hwCat.id },
  ];

  for (let i = 0; i < ticketData.length; i++) {
    const existing = await prisma.ticket.findUnique({ where: { tenantId_number: { tenantId: tenant.id, number: i + 1 } } });
    if (!existing) {
      await prisma.ticket.create({
        data: {
          tenantId: tenant.id,
          number: i + 1,
          description: `Sample ticket description for: ${ticketData[i].title}`,
          createdById: endUser.id,
          assignedToId: tech.id,
          teamId: team.id,
          ...ticketData[i],
        },
      });
    }
  }
  console.log("✅ Sample tickets created");

  // Create sample assets
  const assetData = [
    { name: "MacBook Pro 16\" - Carol User", type: AssetType.HARDWARE, status: AssetStatus.DEPLOYED, serialNumber: "C02XG2JHJGH5", assignedToId: endUser.id },
    { name: "Dell PowerEdge R740 - Web Server", type: AssetType.HARDWARE, status: AssetStatus.DEPLOYED, location: "Data Center Rack A1" },
    { name: "Microsoft 365 E3 - 50 seats", type: AssetType.SOFTWARE, status: AssetStatus.DEPLOYED },
    { name: "Cisco Catalyst 9300 Switch", type: AssetType.HARDWARE, status: AssetStatus.DEPLOYED, location: "Network Closet 2F" },
    { name: "AWS EC2 - Production API", type: AssetType.CLOUD_RESOURCE, status: AssetStatus.DEPLOYED },
  ];

  for (const a of assetData) {
    const existing = await prisma.asset.findFirst({ where: { tenantId: tenant.id, name: a.name } });
    if (!existing) {
      await prisma.asset.create({ data: { tenantId: tenant.id, ...a } });
    }
  }
  console.log("✅ Sample assets created");

  // Create KB articles
  const articles = [
    { title: "How to reset your VPN credentials", body: "## Steps\n1. Go to vpn.company.com\n2. Click 'Forgot Password'\n3. Enter your corporate email\n4. Follow the reset link\n\n## Notes\nVPN credentials sync with your Active Directory password.", tags: ["vpn", "password"] },
    { title: "Setting up Microsoft Teams on macOS", body: "## Installation\n1. Download Teams from teams.microsoft.com\n2. Install the .pkg file\n3. Sign in with your corporate email\n\n## Troubleshooting\nIf Teams won't launch, try: `rm -rf ~/Library/Application\\ Support/Microsoft/Teams`", tags: ["teams", "macos", "software"] },
    { title: "Printer setup guide - 3rd Floor", body: "## Network Printer\n- IP: 192.168.1.50\n- Queue: \\\\printserver\\3F-HP-LaserJet\n\n## Driver\nDownload HP Universal Print Driver from the IT portal.", tags: ["printer", "hardware"] },
  ];

  for (const a of articles) {
    const existing = await prisma.kbArticle.findFirst({ where: { tenantId: tenant.id, title: a.title } });
    if (!existing) {
      await prisma.kbArticle.create({
        data: {
          tenantId: tenant.id,
          authorId: admin.id,
          status: KbArticleStatus.PUBLISHED,
          viewCount: Math.floor(Math.random() * 200),
          thumbsUp: Math.floor(Math.random() * 50),
          ...a,
        },
      });
    }
  }
  console.log("✅ KB articles created");

  // Create catalog items
  const catalogItems = [
    { name: "New Laptop Request", description: "Request a new laptop for a new hire or replacement.", icon: "💻", estimatedDays: 5, requiresApproval: true },
    { name: "Software License Request", description: "Request a new software license (Adobe, Zoom, etc.).", icon: "📦", estimatedDays: 2, requiresApproval: true },
    { name: "VPN Access", description: "Request VPN access for remote work.", icon: "🔒", estimatedDays: 1, requiresApproval: false },
    { name: "Email Distribution List", description: "Create or modify an email distribution list.", icon: "📧", estimatedDays: 1, requiresApproval: false },
    { name: "New User Onboarding", description: "Set up accounts and equipment for a new employee.", icon: "👤", estimatedDays: 3, requiresApproval: true },
  ];

  for (const item of catalogItems) {
    const existing = await prisma.catalogItem.findFirst({ where: { tenantId: tenant.id, name: item.name } });
    if (!existing) {
      await prisma.catalogItem.create({ data: { tenantId: tenant.id, ...item } });
    }
  }
  console.log("✅ Catalog items created");

  // Create a sample change request
  const existingChange = await prisma.changeRequest.findFirst({ where: { tenantId: tenant.id } });
  if (!existingChange) {
    await prisma.changeRequest.create({
      data: {
        tenantId: tenant.id,
        title: "Upgrade network switches to firmware v17.3",
        type: ChangeType.NORMAL,
        status: ChangeStatus.PENDING_APPROVAL,
        description: "Upgrade all Cisco Catalyst 9300 switches to firmware 17.3.1 to address CVE-2024-20399.",
        riskAssessment: "Medium risk. Switches will be unavailable for ~5 minutes each during upgrade.",
        rollbackPlan: "Downgrade to previous firmware version 17.2.1 if issues arise.",
        requestedById: admin.id,
        scheduledStart: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        scheduledEnd: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
      },
    });
  }
  console.log("✅ Sample change request created");

  console.log("\n🎉 Seed complete!");
  console.log("\n📋 Login credentials:");
  console.log("   Workspace: demo");
  console.log("   Admin:     admin@demo.com / password123");
  console.log("   Tech:      tech@demo.com  / password123");
  console.log("   User:      user@demo.com  / password123");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
