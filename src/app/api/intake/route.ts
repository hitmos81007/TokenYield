import "server-only";
import { intakeRuntime } from "@/server/intake/config";
import { handleIntake } from "@/server/intake/service";

export const runtime = "nodejs";
export const maxDuration = 25;

export async function POST(request: Request) {
  return handleIntake(request, intakeRuntime(process.env));
}
