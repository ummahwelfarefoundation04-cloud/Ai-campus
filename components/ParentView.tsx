import React, { useState } from 'react';
import { 
  Bell, 
  Calendar, 
  ChevronRight, 
  Clock, 
  LogOut, 
  MapPin, 
  ShieldCheck, 
  User 
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Student, AttendanceRecord } from '../types';
import { MOCK_STUDENTS } from '../constants';

interface ParentViewProps {
  onLogout: () => void;
  attendanceRecords: AttendanceRecord[];
}

const WEEKLY_DATA = [
  { day: 'Mon', hours: 7.5 },
  { day: 'Tue', hours: 6.8 },
  { day: 'Wed', hours: 7.2 },
  { day: 'Thu', hours: 7.0 },
  { day: 'Fri', hours: 6.5 },
];

const ParentView: React.FC<ParentViewProps> = ({ onLogout, attendanceRecords }) => {
  const [studentId, setStudentId] = useState('');
  const [currentUser, setCurrentUser] = useState<Student | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate login - allow any of the mock IDs or just auto-login the first one for demo
    const student = MOCK_STUDENTS.find(s => s.id === studentId) || MOCK_STUDENTS[0];
    setCurrentUser(student);
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white max-w-md w-full rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 text-blue-600 mb-4">
              <ShieldCheck size={32} />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">Parent Portal</h1>
            <p className="text-slate-500 mt-2">Enter your child's Student ID to view real-time attendance.</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Student ID</label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="e.g., ST-2024-001"
                className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
              <div className="bg-slate-50 p-3 rounded text-xs text-slate-500 mt-3 border border-slate-100">
                <p className="font-semibold mb-1">Demo IDs:</p>
                <div className="grid grid-cols-2 gap-1">
                  <code>ST-2024-001 (Alex)</code>
                  <code>ST-2024-002 (Sarah)</code>
                  <code>ST-2024-003 (Michael)</code>
                  <code>ST-2024-004 (Emily)</code>
                </div>
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors shadow-lg shadow-blue-600/20"
            >
              Access Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Filter records for this student (using simple name matching for demo since Admin generates names)
  const myRecords = attendanceRecords.filter(r => 
    r.studentId === currentUser.name || r.studentId === currentUser.id
  ).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  const latestRecord = myRecords[0];
  const isPresent = latestRecord?.type === 'CHECK_IN';

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="bg-white sticky top-0 z-30 border-b border-slate-200 shadow-sm">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="h-10 w-10 rounded-full overflow-hidden border-2 border-slate-100">
                <img src={currentUser.photoUrl} alt={currentUser.name} className="h-full w-full object-cover" />
             </div>
             <div>
               <h2 className="font-bold text-slate-800 text-sm leading-tight">{currentUser.name}</h2>
               <p className="text-[10px] text-slate-500 font-medium">
                 {currentUser.grade} • Sec {currentUser.section || 'A'} • Roll {currentUser.rollNumber || 'N/A'}
               </p>
             </div>
          </div>
          <button onClick={onLogout} className="p-2 text-slate-400 hover:text-slate-600">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-6">
        
        {/* Status Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 relative overflow-hidden">
          <div className={`absolute top-0 right-0 p-4 opacity-10 transform translate-x-1/4 -translate-y-1/4`}>
            <ShieldCheck size={120} className={isPresent ? "text-green-600" : "text-slate-400"} />
          </div>
          
          <div className="relative z-10">
            <h3 className="text-slate-500 text-sm font-medium mb-1">Current Status</h3>
            <div className="flex items-center gap-3 mb-4">
              <span className={`inline-block w-3 h-3 rounded-full ${isPresent ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`}></span>
              <span className={`text-3xl font-bold ${isPresent ? 'text-green-600' : 'text-slate-600'}`}>
                {isPresent ? 'On Campus' : 'Checked Out'}
              </span>
            </div>
            
            {latestRecord ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                <Clock size={14} className="text-slate-400" />
                <span className="text-xs font-medium text-slate-600">
                  Last update: {latestRecord.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </span>
                <span className="text-slate-300">|</span>
                <MapPin size={14} className="text-slate-400" />
                <span className="text-xs font-medium text-slate-600">{latestRecord.location}</span>
              </div>
            ) : (
                <div className="text-sm text-slate-500">No attendance data available yet.</div>
            )}
          </div>
        </div>

        {/* Weekly Chart */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800">Weekly Attendance</h3>
            <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded">Last 5 Days</span>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WEEKLY_DATA}>
                <XAxis 
                  dataKey="day" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fontSize: 12, fill: '#94a3b8'}} 
                  dy={10}
                />
                <Tooltip 
                  cursor={{fill: '#f1f5f9'}}
                  contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
                  {WEEKLY_DATA.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.hours > 7 ? '#3b82f6' : '#94a3b8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity Timeline */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Calendar size={18} className="text-blue-500" />
            Today's Timeline
          </h3>
          
          <div className="space-y-6 relative before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100">
            {myRecords.length === 0 && (
              <p className="text-sm text-slate-400 pl-10">No records for today yet.</p>
            )}
            {myRecords.map((record, idx) => (
              <div key={idx} className="relative flex items-start gap-4">
                <div className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm ${
                  record.type === 'CHECK_IN' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'
                }`}>
                  {record.type === 'CHECK_IN' ? <ShieldCheck size={18} /> : <LogOut size={18} />}
                </div>
                <div className="flex-1 py-1">
                  <div className="flex justify-between items-center">
                    <h4 className="font-medium text-slate-800 text-sm">
                      {record.type === 'CHECK_IN' ? 'Arrived at School' : 'Left School Premises'}
                    </h4>
                    <span className="text-xs font-mono text-slate-400">
                      {record.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin size={12} /> {record.location}
                  </p>
                  {record.imageUrl && (
                    <div className="mt-2 rounded-lg overflow-hidden h-20 w-32 border border-slate-200">
                       <img src={record.imageUrl} alt="proof" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          
          <button className="w-full mt-4 py-2 text-sm text-blue-600 font-medium flex items-center justify-center gap-1 hover:bg-blue-50 rounded-lg transition-colors">
            View Full History <ChevronRight size={16} />
          </button>
        </div>

        {/* Notifications */}
        <div className="bg-blue-600 rounded-2xl p-6 text-white shadow-lg shadow-blue-600/20">
          <div className="flex items-start gap-3">
             <div className="bg-white/20 p-2 rounded-lg">
                <Bell size={20} />
             </div>
             <div>
               <h3 className="font-bold text-sm mb-1">Attendance Alert Setup</h3>
               <p className="text-xs text-blue-100 leading-relaxed mb-3">
                 Get instant notifications via SMS or WhatsApp when your child arrives or leaves school.
               </p>
               <button className="bg-white text-blue-600 text-xs font-bold px-4 py-2 rounded-lg hover:bg-blue-50 transition-colors">
                 Configure Alerts
               </button>
             </div>
          </div>
        </div>

      </main>
    </div>
  );
};

export default ParentView;