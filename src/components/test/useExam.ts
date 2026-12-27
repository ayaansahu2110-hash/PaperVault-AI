import { useRouter } from "next/navigation";
import { confirmAction } from "../ui/confirmAction";
import { useVault } from "../Shell";
import { start } from "@/lib/paper";
import type { Paper } from "@/lib/types";
export function useExam() {
  const router = useRouter(),
    { data, save } = useVault();
  return async (paper: Paper) => {
    if (
      data.active &&
      !(await confirmAction(
        "Replace the unfinished test? Its answers will be lost.",
        "Replace test",
      ))
    )
      return;
    await save({
      ...data,
      active: {
        ...start(paper),
        hints: Object.fromEntries(
          paper.questions.map((q, i) => [i, data.studyHints?.[q.id] ?? 0]),
        ),
      },
    });
    router.push("/test/run");
  };
}
