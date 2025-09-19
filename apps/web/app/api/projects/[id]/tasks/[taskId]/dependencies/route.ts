import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@workspace/database/client";
import { taskDependencySchema } from "@workspace/database/schemas";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; taskId: string }> },
) {
  try {
    const { id, taskId } = await params;
    const body = await request.json();
    const validation = taskDependencySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(validation.error.errors, { status: 400 });
    }

    // Check if both tasks exist and belong to the project
    const [task, dependsOnTask] = await Promise.all([
      prisma.task.findUnique({
        where: { id: taskId, projectId: id },
      }),
      prisma.task.findUnique({
        where: { id: validation.data.dependsOnId, projectId: id },
      }),
    ]);

    if (!task || !dependsOnTask) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Prevent self-dependency
    if (taskId === validation.data.dependsOnId) {
      return NextResponse.json(
        { error: "Task cannot depend on itself" },
        { status: 400 },
      );
    }

    const dependency = await prisma.taskDependency.create({
      data: {
        taskId,
        dependsOnId: validation.data.dependsOnId,
      },
      include: { dependsOn: true },
    });

    return NextResponse.json(dependency, { status: 201 });
  } catch (error) {
    console.error("Failed to create dependency:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; taskId: string }> },
) {
  try {
    const { taskId } = await params;
    const body = await request.json();
    const validation = taskDependencySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(validation.error.errors, { status: 400 });
    }

    await prisma.taskDependency.deleteMany({
      where: {
        taskId,
        dependsOnId: validation.data.dependsOnId,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error removing dependency:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
