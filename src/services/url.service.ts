import { PrismaClient } from '@prisma/client';
import { AppError } from '../types';
import { generateShortCode } from '../utils/url.utils';

const prisma = new PrismaClient();

export class LinkService {
  // Create a new shortened link
  async createLink(userId: string, originalUrl: string) {
    const shortCode = generateShortCode();

    const link = await prisma.link.create({
      data: {
        user_id: userId,
        original_url: originalUrl,
        short_code: shortCode,
      },
    });

    return {
      id: link.id,
      short_code: link.short_code,
      original_url: link.original_url,
      click_count: link.click_count,
      created_at: link.created_at,
    };
  }

  // Get original URL by short code and increment clicks
  async getOriginalUrlAndIncrementClicks(shortCode: string) {
    const link = await prisma.link.findUnique({
      where: { short_code: shortCode },
    });

    if (!link) {
      throw new AppError(404, 'LINK_NOT_FOUND', `Short link "${shortCode}" not found`);
    }

    // Increment clicks
    await prisma.link.update({
      where: { short_code: shortCode },
      data: { click_count: link.click_count + 1 },
    });

    return link.original_url;
  }

  // Get user's links
  async getUserLinks(userId: string) {
    const links = await prisma.link.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' },
    });

    return links.map((link) => ({
      id: link.id,
      short_code: link.short_code,
      original_url: link.original_url,
      click_count: link.click_count,
      created_at: link.created_at,
    }));
  }

  // Get link statistics
  async getLinkStats(shortCode: string) {
    const link = await prisma.link.findUnique({
      where: { short_code: shortCode },
      select: {
        id: true,
        short_code: true,
        original_url: true,
        click_count: true,
        created_at: true,
      },
    });

    if (!link) {
      throw new AppError(404, 'LINK_NOT_FOUND', `Short link "${shortCode}" not found`);
    }

    return {
      id: link.id,
      short_code: link.short_code,
      original_url: link.original_url,
      click_count: link.click_count,
      created_at: link.created_at,
    };
  }
}

export const linkService = new LinkService();
