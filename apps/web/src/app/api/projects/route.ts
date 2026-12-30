import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { parseJsonBody } from "@/shared/http/parse-body";
import { readSessionToken } from "@/shared/security/cookies";
import { createProjectSchema } from "@/slices/projects/projects.schema";

export async function GET(request: NextRequest) {
  try {
    const { authService, projectsService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const projects = await projectsService.listProjects(actor);
    return NextResponse.json({ projects });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { authService, projectsService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const input = await parseJsonBody(request, createProjectSchema);
    const project = await projectsService.createProject(actor, input);
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
