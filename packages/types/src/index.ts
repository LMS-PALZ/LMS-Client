export type StaffPortalRole = "super_admin" | "admin" | "tutor" | "trainer";
export type UserRole = "students" | StaffPortalRole;

export type UserStatus = "active" | "pending" | "suspended";

export type AssignmentStatus =
  | "not-started"
  | "published"
  | "draft"
  | "closed"
  | "archive"
  | "submitted"
  | "graded"
  | "returned"
  | "overdue";

export type ModuleType = "live" | "recorded" | "reading";

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: string;
  accessToken: string;
}

export interface CourseSummary {
  id: string;
  title: string;
  trainerName: string;
  bannerUrl?: string;
  progressPercent: number;
}

export type SessionDisplayStatus = "live" | "upcoming" | "ended" | "countdown";

export interface LiveSessionItem {
  id: string;
  title: string;
  courseName: string;
  startsAt: string;
  isLive: boolean;
  endsAt?: string;
  meetingUrl?: string;
  description?: string;
  /** Present when the session belongs to a non-primary (e.g. general) program. */
  programId?: string;
  zoomJoinUrl?: string;
  lessonType?: string;
  recordingUrl?: string;
  durationMinutes?: number;
}

export type {
  StudentMe,
  StudentMeLiveGeneralProgram,
  StudentMeLiveLesson,
  StudentMeProgram,
  StudentMeStudent,
} from "./student-me";

export interface StudentProgress {
  overallScorePercent: number;
  enrolledProgramTitle: string;
}

export interface GoogleClassroomCourse {
  id: string;
  name: string;
  section?: string;
  description?: string;
  courseState: string;
  alternateLink?: string;
}

export interface GoogleClassroomCourseWork {
  id: string;
  courseId: string;
  title: string;
  dueAt?: string;
  maxPoints?: number;
  workType: string;
  alternateLink?: string;
}

export interface CurriculumWeek {
  id: string;
  title: string;
  subtitle?: string;
  lessons: CurriculumLesson[];
}

export interface CurriculumLesson {
  id: string;
  title: string;
  type: ModuleType;
  scheduledAt?: string;
  completed: boolean;
  sessionId?: string;
}

export interface AssignmentListItem {
  id: string;
  title: string;
  courseId: string;
  courseName: string;
  dueAt: string;
  status: AssignmentStatus;
  moduleLabel?: string;
  weightPercent?: number;
  scoreDisplay?: string;
}

export type { AvailableProgram } from "./programs";
export type {
  AdminProgram,
  AdminProgramListResponse,
  CreateProgramPayload,
  ProgramStatus,
  UpdateProgramStatusPayload,
} from "./admin-program";
export type {
  AdminTransaction,
  AdminTransactionDetail,
  AdminTransactionListMeta,
  AdminTransactionListResult,
  AdminTransactionPagination,
  TransactionStatus,
} from "./admin-transaction";
export type {
  ProgramApplicant,
  ProgramApplicantStatus,
  ProgramApplicantsResponse,
} from "./program-applicant";
export type {
  ClassroomLessonResource,
  ClassroomLessonType,
  ProgramClassroomLesson,
  ProgramClassroomModule,
  ProgramClassroomSummary,
  UpsertClassroomLessonPayload,
  UpsertClassroomModulePayload,
  UpsertProgramClassroomPayload,
} from "./program-classroom";

export interface NotificationDto {
  id: string;
  message: string;
  createdAt: string;
  read: boolean;
  href?: string;
  kind?: string;
}

export interface CustomSelectProps {
  placeholder: string;
  options: string[];
  value: string;
  className?: string;
  onChange: (value: string) => void;
  error?: string;
  showErrorMessage?: boolean;
}

export interface NotificationItem {
  id: string;
  message: string;
  createdAt: string;
  read: boolean;
  href?: string;
  kind?: string;
}

export interface StudentProfile {
  firstName: string;
  lastName: string;
  programTitle: string;
  image?: string;
  status: "active" | "suspended" | string;
}

export interface StudentOverallCompletion {
  week: number;
  totalWeeks: number;
}

export interface StudentInfo {
  email: string;
  phoneNumber: string;
  cohortName: string;
  enrollmentDate: string;
  progressPercent?: number;
  overallCompletion?: StudentOverallCompletion;
  cumulativeScore?: number;
  idDocumentUrl?: string;
}

/** Full admin student detail payload from GET /admins/students/:id */
export interface AdminStudentDetails {
  id: string;
  /** Enrolled program id, used to load the student's assessments. */
  programId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  program?: string;
  programTitle: string;
  cohortName: string;
  enrollmentDate: string;
  status: "active" | "suspended" | string;
  progressPercent: number;
  overallCompletion: StudentOverallCompletion;
  cumulativeScore: number;
  sessionAttendance: AttendanceRecord[];
  image?: string;
}

export interface ProgressData {
  progressPercent: number;
  completed: number;
  total: number;
  description?: string;
}

export type AttendanceStatus = "present" | "absent" | "not_recorded";

export interface AttendanceRecord {
  id?: string;
  title: string;
  date: string;
  week: string;
  status: AttendanceStatus;
}

export interface ProgressCardProps {
  title: string;
  data: ProgressData;
}

export type Status =
  | "Good standing"
  | "flagged"
  | "access-revoked"
  | "active"
  | "pending"
  | "invited"
  | "suspended"
  | "published";

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  programTitle: string;
  progressPercent: number;
  onboardingProgress?: string;
  statusLabel?: string;
  attendance?: {
    display: string;
  };
  status: Status;
}

export interface StudentStat {
  id: string;
  title: string;
  value: number;
  description: string;
}

export interface StaffAssignment {
  _id: string;
  title: string;
  programTitle?: string;
  progressPercent?: number;
  module: string;
  weight: number;
  dueDate: string;
  submissions: {
    submitted: number | string;
    total: number | string;
    graded?: number | string;
    pendingReview?: number | string;
  };
  status: Status | string;
}

export interface StaffAssignmentsubmitted {
  _id: string;
  assessmentId: string;
  programId: string;
  studentId: {
    _id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
  profile: {
    photo: {
      url: string;
    };
  };
  submissionType: "file" | "url" | "link" | "offline";
  /** "offline" when an admin recorded the grade for work done off-platform. */
  submissionSource?: "online" | "offline";
  file?: {
    url: string;
    originalName: string;
    fileType: string;
    fileSizeMb: number;
  };
  submissionLink?: string | null;
  status: Status;
  score: number | null;
  feedback: string | null;
  comment: string | null;
  /** Staff-only; set on offline grades. */
  internalNote?: string | null;
  /** Staff-only evidence file on offline grades (the API's field name). */
  internalEvidence?: {
    url: string | null;
    originalName?: string | null;
    fileType?: string | null;
    fileSizeMb?: number | null;
  } | null;
  /** Older/alternate name for internalEvidence. */
  evidence?: {
    url: string;
    originalName?: string;
    fileType?: string;
    fileSizeMb?: number;
  } | null;
  submittedAt: string | null;
  gradedAt?: string | null;
  /** Staff who entered the grade, when the API populates it. */
  gradedBy?: unknown;
}

export interface Trainers {
  id: string;
  name: string;
  email?: string;
  role?: string;
  assignedProgram: string;
  inviteAcceptedAt: string;
  status: Status;
}

export interface Admins {
  id: string;
  name: string;
  email?: string;
  role: string;
  inviteAcceptedAt: string;
  status: Status;
}

export interface AssessmentSubmission {
  id: string;
  studentName: string;
  avatar: string;
  assessmentTitle: string;
  submissionType: string;
  submittedAt: string;
  avatarUrl: string;
  status?: string;
  submissionId?: string;
}
