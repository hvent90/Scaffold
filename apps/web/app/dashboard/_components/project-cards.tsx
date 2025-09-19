import { prisma } from "@workspace/database/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Button } from "@workspace/ui/components/button";
import { FolderOpen, Plus } from "lucide-react";
import Link from "next/link";

export async function ProjectCards() {
  const projects = await prisma.project.findMany({
    take: 6,
    orderBy: {
      updatedAt: "desc",
    },
  });

  if (projects.length === 0) {
    return (
      <div className="grid auto-rows-min gap-4 md:grid-cols-3">
        <Card className="aspect-video">
          <CardContent className="flex flex-col items-center justify-center h-full pt-6">
            <Plus className="h-8 w-8 text-muted-foreground mb-2" />
            <p className="text-center text-muted-foreground text-sm">
              No projects yet
            </p>
            <Button asChild variant="outline" size="sm" className="mt-2">
              <Link href="/projects">Create Project</Link>
            </Button>
          </CardContent>
        </Card>
        <div className="bg-muted/50 aspect-video rounded-xl" />
        <div className="bg-muted/50 aspect-video rounded-xl" />
      </div>
    );
  }

  return (
    <div className="grid auto-rows-min gap-4 md:grid-cols-3">
      {projects.map((project) => (
        <Card key={project.id} className="aspect-video">
          <CardHeader className="pb-2">
            <CardTitle className="text-base truncate">{project.name}</CardTitle>
            <CardDescription className="text-xs truncate">
              {project.path}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Updated {new Date(project.updatedAt).toLocaleDateString()}
              </span>
              <Button variant="ghost" size="sm" asChild>
                <Link href="#" className="flex items-center gap-1">
                  <FolderOpen className="h-3 w-3" />
                  Open
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
      {projects.length < 3 && (
        <>
          {Array.from({ length: 3 - projects.length }).map((_, i) => (
            <div
              key={`placeholder-${i}`}
              className="bg-muted/50 aspect-video rounded-xl"
            />
          ))}
        </>
      )}
    </div>
  );
}
