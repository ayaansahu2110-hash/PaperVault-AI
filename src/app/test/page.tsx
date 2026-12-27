import { PaperBuilder } from "@/components/test/PaperBuilder";
import { SharedPaper } from "@/components/test/SharedPaper";
export default async function Test({
  searchParams,
}: {
  searchParams: Promise<{ shared?: string; tour?: string }>;
}) {
  const { shared, tour } = await searchParams;
  if (shared !== undefined) return <SharedPaper key={shared} code={shared} />;
  return <PaperBuilder blueprintTour={tour === "blueprint"} />;
}
