"use client";

import { useState, useEffect } from "react";

interface Project {
  id: string;
  name: string;
  path: string;
  createdAt: string;
  updatedAt: string;
}

interface ProjectItem {
  title: string;
  url: string;
}

interface UseProjectsReturn {
  projects: ProjectItem[];
  loading: boolean;
  error: string | null;
}

export function useProjects(): UseProjectsReturn {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProjects() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/projects");

        if (!response.ok) {
          throw new Error(`Failed to fetch projects: ${response.status}`);
        }

        const data: Project[] = await response.json();

        // Map database projects to sidebar format
        const projectItems: ProjectItem[] = data.map((project) => ({
          title: project.name,
          url: `/dashboard/projects/${project.id}`,
        }));

        setProjects(projectItems);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to fetch projects",
        );
        setProjects([]);
      } finally {
        setLoading(false);
      }
    }

    fetchProjects();
  }, []);

  return { projects, loading, error };
}
