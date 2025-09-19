import { NextResponse } from "next/server";
import { open } from "@tauri-apps/api/dialog";

export async function GET() {
  try {
    const selected = await open({
      directory: true,
      multiple: false,
    });

    if (typeof selected === "string") {
      return NextResponse.json({ path: selected });
    } else {
      return NextResponse.json({ path: null });
    }
  } catch (error) {
    console.error("Failed to open directory dialog:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
