export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  LATE = 'LATE',
  LEFT_EARLY = 'LEFT_EARLY'
}

export interface ClassSchedule {
  startTime: string; // e.g. "08:30" (Class starts)
  lateTime?: string; // e.g. "08:45" (Marked late after this)
  endTime: string;   // e.g. "15:30" (Class ends)
}

export interface AcademicClass {
  id: string;
  name: string;      // e.g. "10th Grade"
  sections: string[]; // e.g. ["A", "B", "C"]
  schedule?: ClassSchedule; // Optional override for time rules
}

export interface Student {
  id: string;
  name: string;
  grade: string;
  section?: string;    // New field
  rollNumber?: string; // New field
  parentName: string;
  photoUrl: string; // Placeholder URL
  email?: string;
  phoneNumber?: string;
  emergencyContact?: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  timestamp: Date;
  type: 'CHECK_IN' | 'CHECK_OUT';
  confidence: number;
  imageUrl?: string; // Snapshot of the recognition
  location: string;
}

export type ViewState = 'LANDING' | 'ADMIN_CCTV' | 'PARENT_PORTAL';

export interface Detection {
  isStudent: boolean;
  studentName: string;
  confidence: number;
  action: 'CHECK_IN' | 'CHECK_OUT';
}

export interface AnalysisResult {
  detected: boolean;
  detections: Detection[];
}