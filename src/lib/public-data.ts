import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import type { PublicModule } from "@/components/ModuleRows";

export const PUBLIC_CONTENT_TAG = "public-content";

export type PublicNews = {
  id: string;
  slug: string;
  title: string;
  content: string;
  createdAt: string;
};

async function loadLanding() {
  const [profile, modules, news] = await Promise.all([
    prisma.schoolProfile.findUnique({
      where: { id: "sman6garut" },
      select: { tagline: true, vision: true, email: true, phone: true },
    }),
    prisma.module.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      take: 3,
      select: {
        id: true,
        title: true,
        category: true,
        description: true,
        videoUrl: true,
        pdfUrl: true,
        order: true,
      },
    }),
    prisma.news.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { id: true, slug: true, title: true, content: true, createdAt: true },
    }),
  ]);

  return {
    profile,
    modules: modules satisfies PublicModule[],
    news: news.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })),
  };
}

export const getLandingData = unstable_cache(loadLanding, ["public-landing"], {
  revalidate: 300,
  tags: [PUBLIC_CONTENT_TAG],
});

async function loadModules(): Promise<PublicModule[]> {
  return prisma.module.findMany({
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      title: true,
      category: true,
      description: true,
      videoUrl: true,
      pdfUrl: true,
      order: true,
    },
  });
}

export const getPublicModules = unstable_cache(loadModules, ["public-modules"], {
  revalidate: 300,
  tags: [PUBLIC_CONTENT_TAG],
});

async function loadNews(): Promise<PublicNews[]> {
  const news = await prisma.news.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
    select: { id: true, slug: true, title: true, content: true, createdAt: true },
  });
  return news.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() }));
}

export const getPublicNews = unstable_cache(loadNews, ["public-news"], {
  revalidate: 300,
  tags: [PUBLIC_CONTENT_TAG],
});

async function loadProfile() {
  return prisma.schoolProfile.findUnique({
    where: { id: "sman6garut" },
    select: { vision: true, mission: true },
  });
}

export const getPublicProfile = unstable_cache(loadProfile, ["public-profile"], {
  revalidate: 300,
  tags: [PUBLIC_CONTENT_TAG],
});
