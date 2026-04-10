import SqlLabShell from "@/components/sql-lab-shell";

type PracticePageProps = {
  searchParams: Promise<{
    exercise?: string | string[] | undefined;
    scenario?: string | string[] | undefined;
  }>;
};

function getSingleValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PracticePage(props: PracticePageProps) {
  const searchParams = await props.searchParams;
  const initialScenarioId = getSingleValue(searchParams.scenario);
  const initialExerciseId = getSingleValue(searchParams.exercise);

  return (
    <main className="px-3 py-3 md:px-5 md:py-4">
      <div className="mx-auto max-w-[1600px]">
        <SqlLabShell
          initialExerciseId={initialExerciseId}
          initialScenarioId={initialScenarioId}
        />
      </div>
    </main>
  );
}
