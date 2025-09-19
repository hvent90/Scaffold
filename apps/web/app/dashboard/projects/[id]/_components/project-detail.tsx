"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Button } from "@workspace/ui/components/button";
import { EditProjectForm } from "./edit-project-form";
import { ProjectActions } from "./project-actions";

interface Project {
  id: string;
  name: string;
  path: string;
  createdAt: string;
  updatedAt: string;
}

interface ProjectDetailProps {
  project: Project;
}

export function ProjectDetail({ project }: ProjectDetailProps) {
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <div className="max-w-2xl">
        <EditProjectForm
          project={project}
          onCancel={() => setIsEditing(false)}
        />
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">
              {project.name}
            </h1>
            <p className="text-muted-foreground mt-2">
              Project details and management
            </p>
          </div>
        </div>
        <ProjectActions
          projectId={project.id}
          projectName={project.name}
          onEdit={() => setIsEditing(true)}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Project Information</CardTitle>
            <CardDescription>Details about this project</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">
                Name
              </label>
              <p className="text-lg font-medium">{project.name}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">
                Path
              </label>
              <p className="text-sm font-mono bg-muted p-2 rounded">
                {project.path}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">
                Created
              </label>
              <p className="text-sm">
                {new Date(project.createdAt).toLocaleDateString()} at{" "}
                {new Date(project.createdAt).toLocaleTimeString()}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">
                Last Updated
              </label>
              <p className="text-sm">
                {new Date(project.updatedAt).toLocaleDateString()} at{" "}
                {new Date(project.updatedAt).toLocaleTimeString()}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Project Actions</CardTitle>
            <CardDescription>Manage this project</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button className="w-full" variant="outline">
              Open in Editor
            </Button>
            <Button className="w-full" variant="outline">
              View Files
            </Button>
            <Button className="w-full" variant="outline">
              Run Commands
            </Button>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
