"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Button } from "@workspace/ui/components/button";

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string;
  projectId: string;
  createdAt: Date;
  updatedAt: Date;
  dependencies: Array<{
    id: string;
    taskId: string;
    dependsOnId: string;
    dependsOn: {
      id: string;
      title: string;
      description: string | null;
      status: string;
      projectId: string;
      createdAt: Date;
      updatedAt: Date;
    };
  }>;
}

function getStatusVariant(status: string) {
  switch (status) {
    case "TODO":
      return "bg-gray-100 text-gray-800";
    case "IN_PROGRESS":
      return "bg-blue-100 text-blue-800";
    case "DONE":
      return "bg-green-100 text-green-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

export function TaskList({ tasks }: { tasks: Task[] }) {
  if (tasks.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            No tasks found. Create your first task to get started!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {tasks.map((task) => (
        <Card key={task.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{task.title}</CardTitle>
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusVariant(task.status)}`}
              >
                {task.status.replace("_", " ")}
              </span>
            </div>
            {task.description && (
              <CardDescription>{task.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                Edit
              </Button>
              <Button variant="destructive" size="sm">
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
