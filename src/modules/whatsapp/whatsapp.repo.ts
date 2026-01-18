import { prisma } from "../../infrastructure/db/prisma";

export const WhatsAppRepo = {
  listByUser(userId: string) {
    return prisma.whatsAppConnection.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { username: true } } },
    });
  },

  existsVerified(userId: string, phoneNumber: string) {
    return prisma.whatsAppConnection.findFirst({
      where: { userId, phoneNumber, isVerified: true },
      select: { id: true },
    });
  },

  createVerifiedSlot(userId: string, phoneNumber: string) {
    return prisma.whatsAppConnection.create({
      data: {
        userId,
        phoneNumber,
        twilioPhone: "",
        isVerified: true,
        agentId: null,
      },
      include: { user: { select: { username: true } } },
    });
  },

  findVerifiedConnectionByBoth(phoneNumber: string, twilioPhone: string) {
    return prisma.whatsAppConnection.findFirst({
      where: { phoneNumber, twilioPhone, isVerified: true },
      include: { user: { select: { id: true, username: true } } },
    });
  },

  findOwnedById(userId: string, id: number) {
    return prisma.whatsAppConnection.findFirst({
      where: { id, userId },
    });
  },

  deleteById(id: number) {
    return prisma.whatsAppConnection.delete({ where: { id } });
  },
};
