import { Student, AttendanceRecord, AcademicClass } from './types';

export const TOTAL_STUDENTS = 1500;

export const SCHOOL_CONFIG = {
  defaultStartTime: "08:30", // 24h format
  defaultEndTime: "15:30"
};

// Safe ID generator that works in non-secure contexts (unlike crypto.randomUUID)
export const generateId = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

export const MOCK_CLASSES: AcademicClass[] = [
  { 
    id: 'cls-09', 
    name: '9th Grade', 
    sections: ['A', 'B'],
    schedule: { startTime: '08:00', lateTime: '08:15', endTime: '14:30' } // Early batch
  },
  { 
    id: 'cls-10', 
    name: '10th Grade', 
    sections: ['A', 'B', 'C', 'D'],
    schedule: { startTime: '08:30', lateTime: '08:40', endTime: '15:30' } // Regular batch
  },
  { 
    id: 'cls-11', 
    name: '11th Grade', 
    sections: ['Science', 'Commerce', 'Arts'],
    schedule: { startTime: '09:00', lateTime: '09:10', endTime: '16:00' } // Late batch
  },
  { 
    id: 'cls-12', 
    name: '12th Grade', 
    sections: ['Science', 'Math', 'Bio'],
    schedule: { startTime: '09:00', lateTime: '09:15', endTime: '16:00' }
  },
];

export const MOCK_STUDENTS: Student[] = [
  {
    id: 'ST-2024-001',
    name: 'Alex Johnson',
    grade: '10th Grade',
    section: 'A',
    rollNumber: '101',
    parentName: 'Mr. Johnson',
    photoUrl: 'https://picsum.photos/200/200?random=1',
    email: 'alex.j@school.edu',
    phoneNumber: '+1 (555) 123-4567',
    emergencyContact: '+1 (555) 987-6543'
  },
  {
    id: 'ST-2024-002',
    name: 'Sarah Lee',
    grade: '11th Grade',
    section: 'B',
    rollNumber: '215',
    parentName: 'Mrs. Lee',
    photoUrl: 'https://picsum.photos/200/200?random=2',
    email: 'sarah.l@school.edu',
    phoneNumber: '+1 (555) 234-5678',
    emergencyContact: '+1 (555) 876-5432'
  },
  {
    id: 'ST-2024-003',
    name: 'Michael Chen',
    grade: '9th Grade',
    section: 'A',
    rollNumber: '008',
    parentName: 'Ms. Chen',
    photoUrl: 'https://picsum.photos/200/200?random=3',
    email: 'michael.c@school.edu',
    phoneNumber: '+1 (555) 345-6789',
    emergencyContact: '+1 (555) 765-4321'
  },
  {
    id: 'ST-2024-004',
    name: 'Emily Davis',
    grade: '12th Grade',
    section: 'Science',
    rollNumber: '042',
    parentName: 'Mr. Davis',
    photoUrl: 'https://picsum.photos/200/200?random=4',
    email: 'emily.d@school.edu',
    phoneNumber: '+1 (555) 456-7890',
    emergencyContact: '+1 (555) 654-3210'
  }
];

export const CAMERAS = [
  { id: 'CAM-01', name: 'Main Entrance (Front)', location: 'Gate A' },
  { id: 'CAM-02', name: 'Library Hallway', location: 'Building B' },
  { id: 'CAM-03', name: 'Cafeteria Exit', location: 'Building C' },
  { id: 'CAM-04', name: 'Gymnasium', location: 'Building D' },
];

// Helper to generate a year's worth of mock data for reports
export const generateMockYearlyData = (studentId: string, year: number): AttendanceRecord[] => {
  const records: AttendanceRecord[] = [];
  const today = new Date();
  
  for (let m = 0; m < 12; m++) {
    const daysInMonth = new Date(year, m + 1, 0).getDate();
    
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, m, d);
      
      // Stop if future date
      if (date > today) break;

      // Skip weekends (0 = Sun, 6 = Sat)
      if (date.getDay() === 0 || date.getDay() === 6) continue;

      // Randomly assign Present, Late, or Absent (skip)
      const rand = Math.random();
      
      if (rand > 0.1) { // 90% attendance rate
        const isLate = rand > 0.85; // 15% chance of being late
        
        // Base time: 8:00 AM
        let hours = 8;
        let minutes = Math.floor(Math.random() * 30); // 8:00 - 8:30

        if (isLate) {
          minutes = 30 + Math.floor(Math.random() * 59); // 8:30 - 9:29
        }

        const timestamp = new Date(year, m, d, hours, minutes);
        
        records.push({
          id: `hist-${m}-${d}-${studentId}`,
          studentId: studentId, // Using ID as name linkage for mock
          timestamp: timestamp,
          type: 'CHECK_IN',
          confidence: 0.9 + (Math.random() * 0.1),
          location: 'Gate A'
        });
      }
    }
  }
  return records;
};