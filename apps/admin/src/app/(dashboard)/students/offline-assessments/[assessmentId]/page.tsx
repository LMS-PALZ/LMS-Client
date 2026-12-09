import { OfflineAssessmentStudents } from "@/components/offline-assessments/OfflineAssessmentStudents";

export default async function Page({
  params,
}: {
  params: Promise<{ assessmentId: string }>;
}) {
  const { assessmentId } = await params;

  return <OfflineAssessmentStudents assessmentId={assessmentId} />;
}
