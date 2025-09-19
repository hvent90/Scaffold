import { prisma } from "@workspace/database/client";
import { notFound } from "next/navigation";
import { ProjectDetail } from "./_components/project-detail";

interface ProjectPageProps {
  params: {
    id: string;
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const project = await prisma.project.findUnique({
    where: {
      id: params.id,
    },
  });

  if (!project) {
    notFound();
  }

  return <ProjectDetail project={project} />;
}
