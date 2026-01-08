import React, { useState } from 'react';
import AdminView from './components/AdminView';
import ParentView from './components/ParentView';
import { ViewState, AttendanceRecord, Student, AcademicClass } from './types';
import { Shield, UserCheck, Settings } from 'lucide-react';
import { MOCK_STUDENTS, MOCK_CLASSES } from './constants';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('LANDING');
  
  // Manage students state
  const [students, setStudents] = useState<Student[]>(MOCK_STUDENTS);

  // Manage Academic Classes state
  const [classes, setClasses] = useState<AcademicClass[]>(MOCK_CLASSES);

  // Initialize with some mock data for demonstration purposes
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([
    {
      id: 'mock-1',
      studentId: 'Alex Johnson',
      timestamp: new Date(new Date().setHours(8, 30, 0, 0)),
      type: 'CHECK_IN',
      confidence: 98,
      location: 'Gate A',
      imageUrl: 'https://picsum.photos/seed/alex/200/200'
    },
    {
      id: 'mock-2',
      studentId: 'Sarah Lee',
      timestamp: new Date(new Date().setHours(8, 45, 0, 0)),
      type: 'CHECK_IN',
      confidence: 95,
      location: 'Gate A',
      imageUrl: 'https://picsum.photos/seed/sarah/200/200'
    },
     {
      id: 'mock-3',
      studentId: 'Michael Chen',
      timestamp: new Date(new Date().setHours(9, 0, 0, 0)),
      type: 'CHECK_IN',
      confidence: 92,
      location: 'Gate B',
      imageUrl: 'https://picsum.photos/seed/michael/200/200'
    }
  ]);

  const handleRecordAttendance = (record: AttendanceRecord) => {
    setAttendanceRecords(prev => [record, ...prev].slice(0, 50)); // Keep last 50
  };

  const handleAddStudent = (newStudent: Student) => {
    setStudents(prev => [...prev, newStudent]);
  };

  const handleUpdateStudent = (updatedStudent: Student) => {
    setStudents(prev => prev.map(s => s.id === updatedStudent.id ? updatedStudent : s));
  };

  const handleDeleteStudent = (studentId: string) => {
    setStudents(prev => prev.filter(s => s.id !== studentId));
  };

  // Academic Class Handlers
  const handleAddClass = (newClass: AcademicClass) => {
    setClasses(prev => [...prev, newClass]);
  };

  const handleUpdateClass = (updatedClass: AcademicClass) => {
    setClasses(prev => prev.map(c => c.id === updatedClass.id ? updatedClass : c));
  };

  const handleDeleteClass = (classId: string) => {
    setClasses(prev => prev.filter(c => c.id !== classId));
  };

  const renderLanding = () => (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white p-4">
      <div className="mb-12 text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-blue-500/20 text-blue-400 mb-6 border border-blue-500/50 backdrop-blur-sm">
          <Shield size={40} />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight">SafeCampus AI</h1>
        <p className="text-blue-200 text-lg max-w-lg mx-auto">
          Next-generation student safety & attendance monitoring system powered by Gemini 2.5 Computer Vision.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 w-full max-w-2xl">
        <button
          onClick={() => setCurrentView('PARENT_PORTAL')}
          className="group relative overflow-hidden bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-8 hover:bg-white/15 transition-all duration-300 text-left hover:scale-[1.02] hover:shadow-2xl hover:shadow-blue-500/20"
        >
          <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-blue-500/30 rounded-full blur-2xl group-hover:bg-blue-400/40 transition-all"></div>
          <UserCheck size={32} className="mb-4 text-blue-300 group-hover:text-blue-200" />
          <h2 className="text-2xl font-bold mb-2">Parent Portal</h2>
          <p className="text-slate-300 text-sm">
            Access real-time attendance logs, view check-in times, and monitor your child's status.
          </p>
        </button>

        <button
          onClick={() => setCurrentView('ADMIN_CCTV')}
          className="group relative overflow-hidden bg-slate-800/50 backdrop-blur-md border border-white/10 rounded-2xl p-8 hover:bg-slate-800/70 transition-all duration-300 text-left hover:scale-[1.02] hover:shadow-2xl"
        >
          <div className="absolute bottom-0 left-0 -mb-4 -ml-4 w-24 h-24 bg-purple-500/20 rounded-full blur-2xl group-hover:bg-purple-400/30 transition-all"></div>
          <Settings size={32} className="mb-4 text-purple-300 group-hover:text-purple-200" />
          <h2 className="text-2xl font-bold mb-2">Admin / CCTV</h2>
          <p className="text-slate-300 text-sm">
            Connect camera feeds, run AI facial recognition, and manage system alerts.
          </p>
        </button>
      </div>
      
      <div className="mt-12 text-center text-xs text-slate-500">
        <p>© 2024 SafeCampus Systems. Powered by Google Gemini.</p>
      </div>
    </div>
  );

  return (
    <div className="antialiased text-slate-900">
      {currentView === 'LANDING' && renderLanding()}
      
      {currentView === 'ADMIN_CCTV' && (
        <>
          {/* Back Button Overlay for Demo */}
          <button 
            onClick={() => setCurrentView('LANDING')}
            className="fixed top-4 right-4 z-50 bg-slate-800 text-white px-3 py-1 rounded-md text-xs border border-slate-700 opacity-50 hover:opacity-100"
          >
            Exit Admin
          </button>
          <AdminView 
            onRecordAttendance={handleRecordAttendance} 
            recentRecords={attendanceRecords}
            students={students}
            onAddStudent={handleAddStudent}
            onUpdateStudent={handleUpdateStudent}
            onDeleteStudent={handleDeleteStudent}
            classes={classes}
            onAddClass={handleAddClass}
            onUpdateClass={handleUpdateClass}
            onDeleteClass={handleDeleteClass}
          />
        </>
      )}

      {currentView === 'PARENT_PORTAL' && (
        <ParentView 
          onLogout={() => setCurrentView('LANDING')} 
          attendanceRecords={attendanceRecords}
        />
      )}
    </div>
  );
};

export default App;