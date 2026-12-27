import { seedData } from "@/lib/seedData";

// Public examples only. The student's actual vault stays in the browser.
export function GET() {
  return Response.json(seedData());
}
