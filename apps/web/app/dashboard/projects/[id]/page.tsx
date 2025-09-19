import { prisma } from "@workspace/database/client";
import { notFound } from "next/navigation";
import { ProjectDetail } from "./_components/project-detail";

interface ProjectPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: {
      id,
    },
    include: {
      tasks: {
        include: {
          dependencies: { include: { dependsOn: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!project) {
    notFound();
  }

  return <ProjectDetail project={project} initialTasks={project.tasks} />;
}
