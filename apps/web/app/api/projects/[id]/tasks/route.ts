import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@workspace/database/client";
import { createTaskSchema } from "@workspace/database/schemas";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const tasks = await prisma.task.findMany({
      where: { projectId: id },
      include: {
        dependencies: {
          include: { dependsOn: true },
        },
        dependents: {
          include: { task: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(tasks);
  } catch (error) {
    console.error("Failed to fetch tasks:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    console.log("API called with project ID:", id);
    const body = await request.json();
    console.log("Request body:", body);
    const validation = createTaskSchema.safeParse({
      ...body,
      projectId: id,
    });
    console.log("Validation result:", validation);

    if (!validation.success) {
      console.log("Validation errors:", validation.error.errors);
      return NextResponse.json(validation.error.errors, { status: 400 });
    }

    const newTask = await prisma.task.create({
      data: validation.data,
      include: {
        dependencies: { include: { dependsOn: true } },
        dependents: { include: { task: true } },
      },
    });

    return NextResponse.json(newTask, { status: 201 });
  } catch (error) {
    console.error("Failed to create task:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
