import { prisma } from "@workspace/database/client";

export async function getSidebarProjects() {
  try {
    const projects = await prisma.project.findMany({
      take: 5, // Limit to 5 projects for sidebar
      orderBy: {
        updatedAt: "desc",
      },
      select: {
        id: true,
        name: true,
        path: true,
      },
    });

    return projects.map((project) => ({
      title: project.name,
      url: `/projects?project=${project.id}`, // Link to projects page with project focus
      icon: undefined, // Projects don't need individual icons
    }));
  } catch (error) {
    console.error("Failed to fetch sidebar projects:", error);
    return [];
  }
}
