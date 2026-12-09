import { StudentAssessmentDetail } from "@/components/students-details/StudentAssessmentDetail";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; assessmentId: string }>;
}) {
  const { id, assessmentId } = await params;

  return <StudentAssessmentDetail studentId={id} assessmentId={assessmentId} />;
}
