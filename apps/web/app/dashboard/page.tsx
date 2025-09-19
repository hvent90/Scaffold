import { ProjectCards } from "./_components/project-cards";
import { Button } from "@workspace/ui/components/button";
import Link from "next/link";

export default function Page() {
  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Recent Projects</h2>
        <Button asChild>
          <Link href="/dashboard/projects">View All Projects</Link>
        </Button>
      </div>
      <ProjectCards />
      <div className="bg-muted/50 min-h-[200px] flex-1 rounded-xl md:min-h-min flex items-center justify-center">
        <div className="text-center text-muted-foreground">
          <p className="text-lg mb-2">Ready to start building?</p>
          <p className="text-sm">Create your first project to get started</p>
        </div>
      </div>
    </>
  );
}
