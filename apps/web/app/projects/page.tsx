import { ProjectList } from "./_components/project-list";
import { CreateProjectForm } from "./_components/create-project-form";
import { Suspense } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";

export const dynamic = 'force-dynamic';

export default function ProjectsPage() {
  return (
    <main className="container mx-auto py-12">
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight">Projects</h1>
        <p className="text-muted-foreground mt-2">
          Manage your projects and create new ones.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Your Projects</CardTitle>
              <CardDescription>
                View and manage all your existing projects
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Suspense fallback={<p>Loading projects...</p>}>
                <ProjectList />
              </Suspense>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>Create New Project</CardTitle>
              <CardDescription>
                Start a new project by giving it a name
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CreateProjectForm />
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
