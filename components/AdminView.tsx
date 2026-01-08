import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import Webcam from 'react-webcam';
import { 
  Camera, 
  Activity, 
  Users, 
  Play, 
  Pause, 
  ScanFace, 
  AlertTriangle, 
  LayoutDashboard, 
  Video, 
  FileText,
  TrendingUp,
  UserCheck,
  UserX,
  Clock,
  Settings,
  X,
  CheckCircle,
  Sliders,
  ChevronDown,
  Network,
  Info,
  Cloud,
  Lock,
  Globe,
  Download,
  Laptop,
  Monitor,
  UserPlus,
  Upload,
  Save,
  RefreshCw,
  FlipHorizontal,
  Search,
  Trash2,
  Edit,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Filter,
  GraduationCap,
  Plus
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { analyzeCCTVFrame } from '../services/geminiService';
import { AnalysisResult, AttendanceRecord, Student, AcademicClass } from '../types';
import { CAMERAS, TOTAL_STUDENTS, generateId, SCHOOL_CONFIG, generateMockYearlyData } from '../constants';

interface AdminViewProps {
  onRecordAttendance: (record: AttendanceRecord) => void;
  recentRecords: AttendanceRecord[];
  students: Student[];
  onAddStudent: (student: Student) => void;
  onUpdateStudent?: (student: Student) => void;
  onDeleteStudent?: (studentId: string) => void;
  classes: AcademicClass[];
  onAddClass: (cls: AcademicClass) => void;
  onUpdateClass: (cls: AcademicClass) => void;
  onDeleteClass: (id: string) => void;
}

const SIMULATED_IMAGES = [
  "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80",
];

const MOCK_CHART_DATA = [
  { time: '07:00', students: 50 },
  { time: '07:30', students: 240 },
  { time: '08:00', students: 890 },
  { time: '08:30', students: 1350 },
  { time: '09:00', students: 1420 },
  { time: '09:30', students: 1445 },
];

const AdminView: React.FC<AdminViewProps> = ({ 
  onRecordAttendance, 
  recentRecords, 
  students, 
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  classes,
  onAddClass,
  onUpdateClass,
  onDeleteClass
}) => {
  const [activeTab, setActiveTab] = useState<'DASHBOARD' | 'LIVE' | 'ENROLLMENT' | 'REPORTS' | 'ACADEMICS'>('DASHBOARD');
  
  // Refs
  const webcamRef = useRef<Webcam>(null);
  const enrollmentWebcamRef = useRef<Webcam>(null);
  const streamImgRef = useRef<HTMLImageElement>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState<AnalysisResult | null>(null);
  const [processing, setProcessing] = useState(false);
  
  // Camera Device State
  const [activeCameraId, setActiveCameraId] = useState(CAMERAS[0].id);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | undefined>(undefined);
  
  // IP Camera State
  const [showIpSetup, setShowIpSetup] = useState(false);
  const [ipStreamUrl, setIpStreamUrl] = useState('');
  const [isUsingIpStream, setIsUsingIpStream] = useState(false);
  const [setupTab, setSetupTab] = useState<'LOCAL' | 'CLOUD'>('LOCAL');

  // Ngrok Domain State
  const [useCustomDomain, setUseCustomDomain] = useState(false);
  const [customDomain, setCustomDomain] = useState('');

  // Settings State
  const [showSettings, setShowSettings] = useState(false);
  const [resolution, setResolution] = useState<'720' | '1080' | '4k'>('720');
  const [confidenceThreshold, setConfidenceThreshold] = useState(85);
  const [crowdMode, setCrowdMode] = useState(false);
  const [startTime, setStartTime] = useState(SCHOOL_CONFIG.defaultStartTime);
  const [endTime, setEndTime] = useState(SCHOOL_CONFIG.defaultEndTime);

  const [cameraError, setCameraError] = useState(false);
  const [simIndex, setSimIndex] = useState(0);

  // Enrollment State
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentId, setNewStudentId] = useState('');
  const [newStudentGrade, setNewStudentGrade] = useState('');
  const [newStudentSection, setNewStudentSection] = useState('');
  const [newStudentRoll, setNewStudentRoll] = useState('');
  const [newStudentParent, setNewStudentParent] = useState('');
  const [enrollmentImage, setEnrollmentImage] = useState<string | null>(null);
  const [isCapturingEnrollment, setIsCapturingEnrollment] = useState(false);
  const [enrollmentSuccess, setEnrollmentSuccess] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Enrollment Camera specific state
  const [enrollmentDeviceId, setEnrollmentDeviceId] = useState<string | undefined>(undefined);
  const [enrollmentError, setEnrollmentError] = useState(false);
  const [mirrorEnrollment, setMirrorEnrollment] = useState(true);

  // Reports State
  const [reportStudentId, setReportStudentId] = useState<string>(students[0]?.id || '');
  const [reportMonth, setReportMonth] = useState(new Date().getMonth());
  const [reportYear, setReportYear] = useState(new Date().getFullYear());
  const [cachedMockHistory, setCachedMockHistory] = useState<Record<string, AttendanceRecord[]>>({});

  // Academic Management State
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [isAddingClass, setIsAddingClass] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newSectionName, setNewSectionName] = useState('');
  // Individual Class Schedule State (for editing)
  const [editClassStart, setEditClassStart] = useState('');
  const [editClassLate, setEditClassLate] = useState('');
  const [editClassEnd, setEditClassEnd] = useState('');

  // Stats Calculation
  const presentCount = 1445; 
  const absentCount = TOTAL_STUDENTS - presentCount;
  const lateCount = 42;

  const handleDevices = useCallback(
    (mediaDevices: MediaDeviceInfo[]) =>
      setDevices(mediaDevices.filter(({ kind }) => kind === "videoinput")),
    [setDevices]
  );

  // Initial fetch (might lack labels if permission not yet granted)
  useEffect(() => {
    navigator.mediaDevices.enumerateDevices().then(handleDevices);
  }, [handleDevices]);

  // Callback to fetch devices again once stream is active (this populates labels)
  const onUserMedia = useCallback(() => {
    navigator.mediaDevices.enumerateDevices().then(handleDevices);
    setCameraError(false);
    setEnrollmentError(false);
  }, [handleDevices]);

  // Load saved stream URL on mount
  useEffect(() => {
    const savedUrl = localStorage.getItem('cctv_stream_url');
    if (savedUrl) setIpStreamUrl(savedUrl);
  }, []);

  // Auto-detect if running on HTTPS (Netlify) to suggest Cloud Tab
  useEffect(() => {
    if (window.location.protocol === 'https:' && showIpSetup) {
      setSetupTab('CLOUD');
    }
  }, [showIpSetup]);

  // Reset/Initialize default selections for enrollment when classes load
  useEffect(() => {
    if (classes.length > 0 && !newStudentGrade && !editingStudentId) {
      setNewStudentGrade(classes[0].name);
      if (classes[0].sections.length > 0) {
        setNewStudentSection(classes[0].sections[0]);
      }
    }
  }, [classes, newStudentGrade, editingStudentId]);

  // Populate schedule edit fields when a class is selected
  useEffect(() => {
    if (selectedClassId) {
      const cls = classes.find(c => c.id === selectedClassId);
      if (cls) {
        setEditClassStart(cls.schedule?.startTime || SCHOOL_CONFIG.defaultStartTime);
        setEditClassLate(cls.schedule?.lateTime || cls.schedule?.startTime || SCHOOL_CONFIG.defaultStartTime);
        setEditClassEnd(cls.schedule?.endTime || SCHOOL_CONFIG.defaultEndTime);
      }
    }
  }, [selectedClassId, classes]);

  const getVideoConstraints = () => {
    // If a specific device is selected, use it EXACTLY
    if (selectedDeviceId) {
      const constraints: any = {
        deviceId: { exact: selectedDeviceId }
      };
      
      // Apply resolution only if device supports it
      if (resolution === '1080') { constraints.width = 1920; constraints.height = 1080; }
      else if (resolution === '4k') { constraints.width = 3840; constraints.height = 2160; }
      else { constraints.width = 1280; constraints.height = 720; }
      
      return constraints;
    }

    // Default behavior (Auto Select)
    const base: any = {};
    
    if (resolution === '1080') { base.width = 1920; base.height = 1080; }
    else if (resolution === '4k') { base.width = 3840; base.height = 2160; }
    else { base.width = 1280; base.height = 720; }

    return base;
  };

  const getEnrollmentVideoConstraints = () => {
    // Highly compatible constraints for enrollment
    if (enrollmentDeviceId) {
      return {
        deviceId: { exact: enrollmentDeviceId }
      };
    }
    
    // Default to system default
    return {};
  };

  const getBase64FromUrl = async (url: string): Promise<string> => {
    try {
      const data = await fetch(url);
      const blob = await data.blob();
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
          resolve(reader.result as string);
        }
      });
    } catch (e) {
      console.error("Image load failed", e);
      return "";
    }
  };

  // Function to capture frame from an IP Stream <img> tag
  const captureIpStreamFrame = (): string | null => {
    if (!streamImgRef.current || !hiddenCanvasRef.current) return null;
    
    try {
      const canvas = hiddenCanvasRef.current;
      const ctx = canvas.getContext('2d');
      const img = streamImgRef.current;
      
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        return canvas.toDataURL('image/jpeg');
      }
    } catch (e) {
      console.error("CORS Error capturing IP frame:", e);
      return null;
    }
    return null;
  };

  // Helper to find specific class schedule for a student
  const getStudentSchedule = useCallback((studentNameOrId: string) => {
    // Note: Record studentId is often the Name in this mock setup, or actual ID.
    // Try to find matching student
    const student = students.find(s => s.id === studentNameOrId || s.name === studentNameOrId);
    
    if (student) {
      const studentClass = classes.find(c => c.name === student.grade);
      if (studentClass && studentClass.schedule) {
        return studentClass.schedule;
      }
    }
    
    // Fallback to global config state
    return { startTime, endTime };
  }, [students, classes, startTime, endTime]);

  // Helper to check if a time is "LATE" based on configuration
  const isLateArrival = (date: Date, studentId: string) => {
    const schedule = getStudentSchedule(studentId);
    // Use lateTime if available, otherwise default to startTime
    const thresholdTime = schedule.lateTime || schedule.startTime;
    
    if (!thresholdTime) return false;

    const [startHour, startMinute] = thresholdTime.split(':').map(Number);
    const checkInTime = date.getHours() * 60 + date.getMinutes();
    const ruleTime = startHour * 60 + startMinute;
    return checkInTime > ruleTime;
  };

  // Helper to check if a time is "LEFT EARLY"
  const isEarlyDeparture = (date: Date, studentId: string) => {
    const schedule = getStudentSchedule(studentId);
    if (!schedule.endTime) return false;

    const [endHour, endMinute] = schedule.endTime.split(':').map(Number);
    const checkOutTime = date.getHours() * 60 + date.getMinutes();
    const ruleTime = endHour * 60 + endMinute;
    return checkOutTime < ruleTime;
  };

  const captureAndAnalyze = useCallback(async () => {
    if (processing) return;

    let imageSrc: string | null | undefined = null;

    if (isUsingIpStream) {
       // Capture from IP Stream IMG tag
       imageSrc = captureIpStreamFrame();
       if (!imageSrc) {
         console.warn("Could not capture IP frame (likely CORS). Using simulation.");
         // Fallback to simulation if CORS blocks capture
         const nextIndex = (simIndex + 1) % SIMULATED_IMAGES.length;
         setSimIndex(nextIndex);
         imageSrc = await getBase64FromUrl(SIMULATED_IMAGES[nextIndex]);
       }
    } else if (!cameraError && webcamRef.current) {
      // Capture from Webcam
      imageSrc = webcamRef.current.getScreenshot();
    } 
    
    if (!imageSrc && (cameraError || !webcamRef.current)) {
       const nextIndex = (simIndex + 1) % SIMULATED_IMAGES.length;
       setSimIndex(nextIndex);
       imageSrc = await getBase64FromUrl(SIMULATED_IMAGES[nextIndex]);
    }

    if (!imageSrc) return;

    setProcessing(true);
    // Use the dynamic list of students for identification
    const knownNames = students.map(s => s.name);
    
    const result = await analyzeCCTVFrame(imageSrc, knownNames);
    setLastAnalysis(result);

    if (result.detected && result.detections.length > 0) {
      result.detections.forEach(detection => {
        // Apply confidence threshold filter
        if (detection.isStudent && detection.studentName && (detection.confidence || 0) >= confidenceThreshold) {
           const newRecord: AttendanceRecord = {
            id: generateId(),
            studentId: detection.studentName,
            timestamp: new Date(),
            type: detection.action || 'CHECK_IN',
            confidence: detection.confidence || 85,
            imageUrl: imageSrc!,
            location: CAMERAS.find(c => c.id === activeCameraId)?.location || 'Main Gate'
          };
          onRecordAttendance(newRecord);
        }
      });
    }

    setProcessing(false);
  }, [processing, onRecordAttendance, activeCameraId, cameraError, simIndex, confidenceThreshold, isUsingIpStream, students]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isScanning && activeTab === 'LIVE') {
      interval = setInterval(captureAndAnalyze, 5000); 
    }
    return () => clearInterval(interval);
  }, [isScanning, captureAndAnalyze, activeTab]);

  const handleEnrollmentCapture = () => {
    if (enrollmentWebcamRef.current) {
      const imageSrc = enrollmentWebcamRef.current.getScreenshot();
      if (imageSrc) {
        setEnrollmentImage(imageSrc);
        setIsCapturingEnrollment(false);
        setEnrollmentError(false);
      } else {
        console.warn("Screenshot failed. Camera stream might not be ready.");
      }
    }
  };

  const startEnrollmentCamera = async () => {
    // 1. Force stop live scanning to release camera resources
    setIsScanning(false);
    
    // 2. Reset states
    setEnrollmentError(false);
    setEnrollmentImage(null);

    // 3. Small delay to ensure previous hardware streams are released by the browser
    await new Promise(resolve => setTimeout(resolve, 100));

    // 4. Explicitly request permission
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      // If successful, stop the stream immediately (the Webcam component will grab it again)
      stream.getTracks().forEach(track => track.stop());
      
      // 5. Now render the React Webcam component
      setIsCapturingEnrollment(true);
    } catch (err) {
      console.warn("Camera permission denied:", err);
      setEnrollmentError(true);
      // We still enable 'capturing' to show the error UI, but we'll conditionally skip rendering the Webcam
      setIsCapturingEnrollment(true); 
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEnrollmentImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveStudent = () => {
    if (!newStudentName || !newStudentId || !enrollmentImage) return;
    
    const studentData: Student = {
      id: newStudentId,
      name: newStudentName,
      grade: newStudentGrade || 'Not Specified',
      section: newStudentSection || 'A',
      rollNumber: newStudentRoll || '',
      parentName: newStudentParent || 'Not Specified',
      photoUrl: enrollmentImage,
    };
    
    if (editingStudentId && onUpdateStudent) {
      onUpdateStudent(studentData);
    } else {
      onAddStudent(studentData);
    }
    
    // Reset form
    handleCancelEdit();
    setEnrollmentSuccess(true);
    setTimeout(() => setEnrollmentSuccess(false), 3000);
  };

  const handleEditStudent = (student: Student) => {
    setEditingStudentId(student.id);
    setNewStudentName(student.name);
    setNewStudentId(student.id);
    setNewStudentGrade(student.grade);
    setNewStudentSection(student.section || '');
    setNewStudentRoll(student.rollNumber || '');
    setNewStudentParent(student.parentName);
    setEnrollmentImage(student.photoUrl);
    setIsCapturingEnrollment(false);
  };

  const handleCancelEdit = () => {
    setEditingStudentId(null);
    setNewStudentName('');
    setNewStudentId('');
    setNewStudentGrade(classes[0]?.name || '');
    setNewStudentSection(classes[0]?.sections[0] || '');
    setNewStudentRoll('');
    setNewStudentParent('');
    setEnrollmentImage(null);
    setIsCapturingEnrollment(false);
  };

  const handleDeleteClick = () => {
    if (editingStudentId && onDeleteStudent) {
      if (window.confirm("Are you sure you want to delete this student record? This cannot be undone.")) {
        onDeleteStudent(editingStudentId);
        handleCancelEdit();
      }
    }
  };

  const filteredStudents = students.filter(student => 
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // --- Academic Management Handlers ---

  const handleCreateClass = () => {
    if (!newClassName.trim()) return;
    const newClass: AcademicClass = {
      id: generateId(),
      name: newClassName.trim(),
      sections: [],
      schedule: { startTime: '08:30', lateTime: '08:45', endTime: '15:30' }
    };
    onAddClass(newClass);
    setNewClassName('');
    setIsAddingClass(false);
  };

  const handleAddSection = () => {
    if (!selectedClassId || !newSectionName.trim()) return;
    const cls = classes.find(c => c.id === selectedClassId);
    if (!cls) return;

    if (cls.sections.includes(newSectionName.trim())) {
      alert("Section already exists!");
      return;
    }

    const updatedClass = {
      ...cls,
      sections: [...cls.sections, newSectionName.trim()].sort()
    };
    onUpdateClass(updatedClass);
    setNewSectionName('');
  };

  const handleUpdateSchedule = () => {
     if (!selectedClassId) return;
     const cls = classes.find(c => c.id === selectedClassId);
     if (!cls) return;

     const updatedClass = {
       ...cls,
       schedule: {
         startTime: editClassStart,
         lateTime: editClassLate,
         endTime: editClassEnd
       }
     };
     onUpdateClass(updatedClass);
     alert("Class schedule updated successfully!");
  };

  const handleDeleteSection = (sectionName: string) => {
    if (!selectedClassId) return;
    const cls = classes.find(c => c.id === selectedClassId);
    if (!cls) return;

    if (window.confirm(`Delete Section "${sectionName}"?`)) {
       const updatedClass = {
        ...cls,
        sections: cls.sections.filter(s => s !== sectionName)
      };
      onUpdateClass(updatedClass);
    }
  };

  // --- Reports Logic ---
  
  // Memoized records for the reports view
  const reportData = useMemo(() => {
    // If we don't have cached history for this student, generate it (simulate DB fetch)
    if (reportStudentId && !cachedMockHistory[reportStudentId]) {
      const mockData = generateMockYearlyData(reportStudentId, reportYear);
      setCachedMockHistory(prev => ({ ...prev, [reportStudentId]: mockData }));
      return mockData;
    }
    return cachedMockHistory[reportStudentId] || [];
  }, [reportStudentId, reportYear, cachedMockHistory]);

  const getDayStatus = (day: number) => {
    // Find record for specific year/month/day
    const record = reportData.find(r => {
      const d = r.timestamp;
      return d.getFullYear() === reportYear && d.getMonth() === reportMonth && d.getDate() === day;
    });

    if (!record) return 'ABSENT';
    
    // Check late rule based on stored timestamp vs current configuration
    // (In a real app, 'status' would be stored in DB, but we calculate it here)
    const schedule = getStudentSchedule(reportStudentId);
    const [startHour, startMinute] = (schedule.lateTime || schedule.startTime || startTime).split(':').map(Number);
    
    const arrivalTime = record.timestamp.getHours() * 60 + record.timestamp.getMinutes();
    const ruleTime = startHour * 60 + startMinute;

    return arrivalTime > ruleTime ? 'LATE' : 'PRESENT';
  };

  const daysInReportMonth = new Date(reportYear, reportMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(reportYear, reportMonth, 1).getDay(); // 0 = Sun

  const renderCalendarGrid = () => {
    const grid = [];
    
    // Padding for start of month
    for (let i = 0; i < firstDayOfMonth; i++) {
      grid.push(<div key={`pad-${i}`} className="bg-slate-800/50 rounded-lg aspect-square"></div>);
    }

    const today = new Date();
    
    for (let d = 1; d <= daysInReportMonth; d++) {
      const date = new Date(reportYear, reportMonth, d);
      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
      const isFuture = date > today;
      
      let content = null;
      let statusClass = "bg-slate-800 border-slate-700 text-slate-400"; // Default/Future

      if (!isFuture) {
        if (isWeekend) {
           statusClass = "bg-slate-800/30 border-slate-800 text-slate-600";
        } else {
           const status = getDayStatus(d);
           if (status === 'PRESENT') {
             statusClass = "bg-green-500/20 border-green-500/50 text-green-400";
             content = <span className="text-[10px] font-bold">P</span>;
           } else if (status === 'LATE') {
             statusClass = "bg-yellow-500/20 border-yellow-500/50 text-yellow-400";
             content = <span className="text-[10px] font-bold">L</span>;
           } else {
             statusClass = "bg-red-500/20 border-red-500/50 text-red-400";
             content = <span className="text-[10px] font-bold">A</span>;
           }
        }
      }

      grid.push(
        <div key={d} className={`rounded-lg border aspect-square p-2 flex flex-col justify-between transition-all hover:scale-105 ${statusClass}`}>
           <span className="text-sm font-medium">{d}</span>
           <div className="flex justify-end">{content}</div>
        </div>
      );
    }
    return grid;
  };

  const SidebarItem = ({ id, icon: Icon, label }: { id: typeof activeTab, icon: any, label: string }) => (
    <button
      onClick={() => {
        setActiveTab(id);
        if (id === 'ENROLLMENT') {
          setIsScanning(false); 
        }
      }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
        activeTab === id 
          ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' 
          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <div className="flex h-screen bg-slate-900 text-white overflow-hidden relative">
      
      {/* Hidden Canvas for IP Stream Processing */}
      <canvas ref={hiddenCanvasRef} className="hidden" />

      {/* IP Camera Setup Modal */}
      {showIpSetup && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-800 rounded-2xl border border-slate-700 w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
             {/* ... (Existing IP Setup Content) ... */}
             <div className="p-6 border-b border-slate-700 flex justify-between items-center shrink-0">
               <h3 className="text-xl font-bold flex items-center gap-2"><Network size={20} className="text-blue-500"/> Connect IP Camera</h3>
               <button onClick={() => setShowIpSetup(false)} className="text-slate-400 hover:text-white"><X size={24} /></button>
             </div>
             {/* ... Truncated reusable IP setup code ... */}
              <div className="flex border-b border-slate-700 shrink-0">
               <button onClick={() => setSetupTab('LOCAL')} className={`flex-1 py-3 text-sm font-medium transition-colors ${setupTab === 'LOCAL' ? 'text-blue-400 border-b-2 border-blue-400' : 'text-slate-400 hover:text-white'}`}>Local Network</button>
               <button onClick={() => setSetupTab('CLOUD')} className={`flex-1 py-3 text-sm font-medium transition-colors ${setupTab === 'CLOUD' ? 'text-blue-400 border-b-2 border-blue-400' : 'text-slate-400 hover:text-white'}`}>Cloud Host</button>
             </div>
             <div className="p-6 overflow-y-auto">
                <div className="mt-6 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">{setupTab === 'CLOUD' ? 'Secure Tunnel URL' : 'Local Camera URL'}</label>
                    <input type="text" value={ipStreamUrl} onChange={(e) => setIpStreamUrl(e.target.value)} placeholder="http://..." className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-slate-300" />
                  </div>
                  <button onClick={() => { if(ipStreamUrl) { localStorage.setItem('cctv_stream_url', ipStreamUrl); setIsUsingIpStream(true); setShowIpSetup(false); setCameraError(false); }}} className="w-full py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm font-medium transition-colors flex items-center justify-center gap-2">Connect Stream</button>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Settings Modal - (Reused) */}
      {showSettings && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
           <div className="bg-slate-800 rounded-2xl border border-slate-700 w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
             <div className="p-6 border-b border-slate-700 flex justify-between items-center">
               <h3 className="text-xl font-bold flex items-center gap-2"><Sliders size={20} className="text-blue-500"/> System Configuration</h3>
               <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-white"><X size={24} /></button>
             </div>
             
             <div className="p-6 space-y-6">
               <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 space-y-4">
                  <h4 className="font-bold text-white flex items-center gap-2 text-sm"><Clock size={16} className="text-orange-400"/> Default Attendance Rules</h4>
                  <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Global Start Time (In)</label>
                        <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded p-2 text-sm text-white focus:border-blue-500 outline-none"/>
                     </div>
                     <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1">Global End Time (Out)</label>
                        <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded p-2 text-sm text-white focus:border-blue-500 outline-none"/>
                     </div>
                  </div>
                  <p className="text-[10px] text-slate-500">Note: Class-specific schedules defined in the "Academics" tab will override these global defaults.</p>
               </div>
               <div>
                 <label className="block text-sm font-medium text-slate-400 mb-2">Camera Resolution</label>
                 <div className="grid grid-cols-3 gap-3">
                   {['720', '1080', '4k'].map((res) => (
                     <button key={res} onClick={() => setResolution(res as any)} className={`px-4 py-3 rounded-lg border text-sm font-bold transition-all ${resolution === res ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'}`}>{res === '4k' ? '4K' : res === '1080' ? '1080p' : '720p'}</button>
                   ))}
                 </div>
               </div>
                <div className="flex items-center justify-between bg-slate-900 p-4 rounded-xl border border-slate-700">
                 <div><h4 className="font-medium text-white">High Density Crowd Mode</h4><p className="text-xs text-slate-400">Optimizes AI for multiple faces (Gate Entry)</p></div>
                 <button onClick={() => setCrowdMode(!crowdMode)} className={`w-12 h-6 rounded-full transition-colors relative ${crowdMode ? 'bg-blue-600' : 'bg-slate-600'}`}><div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${crowdMode ? 'left-7' : 'left-1'}`} /></button>
               </div>
             </div>
              <div className="p-6 border-t border-slate-700 bg-slate-900/50 flex justify-end">
               <button onClick={() => setShowSettings(false)} className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">Save Changes</button>
             </div>
           </div>
        </div>
      )}

      {/* Main Sidebar */}
      <div className="w-20 md:w-64 bg-slate-800 border-r border-slate-700 flex flex-col shrink-0">
        <div className="p-6 flex items-center gap-3 text-blue-400">
          <Activity size={28} />
          <h1 className="text-xl font-bold tracking-wider hidden md:block">SECURE<span className="text-white">SYS</span></h1>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          <SidebarItem id="DASHBOARD" icon={LayoutDashboard} label="Dashboard" />
          <SidebarItem id="LIVE" icon={Video} label="Live Monitor" />
          <SidebarItem id="ENROLLMENT" icon={UserPlus} label="Enrollment" />
          <SidebarItem id="ACADEMICS" icon={GraduationCap} label="Academics" />
          <SidebarItem id="REPORTS" icon={CalendarIcon} label="Reports" />
        </nav>

        <div className="p-4 border-t border-slate-700">
          <div className="flex items-center gap-3 text-slate-400">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs hidden md:block">System Online</span>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-900">
        
        {/* Header */}
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-8 bg-slate-900/50 backdrop-blur-xl">
          <h2 className="text-xl font-semibold">
            {activeTab === 'DASHBOARD' ? 'School Overview' : activeTab === 'LIVE' ? 'Live CCTV Monitoring' : activeTab === 'REPORTS' ? 'Attendance Reports' : activeTab === 'ACADEMICS' ? 'Academic Configuration' : 'Student Enrollment'}
          </h2>
          <div className="flex items-center gap-4">
            <button onClick={() => setShowIpSetup(true)} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors flex items-center gap-2 border border-slate-700" title="Connect IP Camera">
              <Network size={18} /><span className="text-xs font-medium hidden sm:inline">Connect Camera</span>
            </button>
            <button onClick={() => setShowSettings(true)} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors" title="System Configuration">
              <Sliders size={20} />
            </button>
            <div className="bg-slate-800 px-3 py-1.5 rounded-full text-xs font-mono text-slate-400 border border-slate-700">
              {new Date().toLocaleDateString()}
            </div>
          </div>
        </header>

        {/* Dashboard View */}
        {activeTab === 'DASHBOARD' && (
          <div className="flex-1 overflow-y-auto p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {/* Stats Cards ... (Keep existing) */}
              <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5"><Users size={100} /></div>
                <p className="text-slate-400 text-sm font-medium mb-1">Total Students</p>
                <h3 className="text-4xl font-bold text-white">{TOTAL_STUDENTS}</h3>
                <div className="mt-4 text-xs text-green-400 flex items-center gap-1"><TrendingUp size={12} /> +12 new this month</div>
              </div>
              <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 relative overflow-hidden">
                 <div className="absolute top-0 right-0 p-4 opacity-5"><UserCheck size={100} /></div>
                <p className="text-slate-400 text-sm font-medium mb-1">Present Today</p>
                <h3 className="text-4xl font-bold text-blue-400">{presentCount}</h3>
                <div className="w-full bg-slate-700 h-1.5 mt-4 rounded-full overflow-hidden"><div className="bg-blue-500 h-full" style={{ width: '96%' }}></div></div>
              </div>
              <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 relative overflow-hidden">
                 <div className="absolute top-0 right-0 p-4 opacity-5"><UserX size={100} /></div>
                <p className="text-slate-400 text-sm font-medium mb-1">Absent</p>
                <h3 className="text-4xl font-bold text-pink-400">{absentCount}</h3>
                <div className="mt-4 text-xs text-slate-500">3 Medical Leaves</div>
              </div>
              <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 relative overflow-hidden">
                 <div className="absolute top-0 right-0 p-4 opacity-5"><Clock size={100} /></div>
                <p className="text-slate-400 text-sm font-medium mb-1">Late Arrivals</p>
                <h3 className="text-4xl font-bold text-orange-400">{lateCount}</h3>
                <div className="mt-4 text-xs text-orange-300">After {startTime} AM</div>
              </div>
            </div>
            {/* ... Keep rest of dashboard ... */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
               <div className="lg:col-span-2 bg-slate-800 p-6 rounded-2xl border border-slate-700">
                <h3 className="font-semibold mb-6 flex items-center gap-2"><Activity size={18} className="text-blue-500" /> Attendance Trend (Today)</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={MOCK_CHART_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                      <XAxis dataKey="time" stroke="#94a3b8" tick={{fontSize: 12}} />
                      <YAxis stroke="#94a3b8" tick={{fontSize: 12}} />
                      <Tooltip contentStyle={{backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc'}} cursor={{fill: '#334155', opacity: 0.4}}/>
                      <Bar dataKey="students" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 flex flex-col">
                <h3 className="font-semibold mb-4 flex items-center gap-2"><FileText size={18} className="text-purple-500" /> Recent Activity</h3>
                <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                  {recentRecords.map((record) => (
                    <div key={record.id} className="flex items-start gap-3 p-3 bg-slate-700/30 rounded-lg">
                      <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center shrink-0 overflow-hidden">
                        {record.imageUrl ? <img src={record.imageUrl} className="w-full h-full object-cover" /> : <Users size={14} />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{record.studentId}</p>
                        <p className="text-xs text-slate-400">{record.type} at {record.location}</p>
                      </div>
                      <span className="ml-auto text-xs text-slate-500 whitespace-nowrap">{record.timestamp.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                    </div>
                  ))}
                  {recentRecords.length === 0 && <p className="text-slate-500 text-sm text-center py-4">No recent activity.</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Live Monitor View */}
        {activeTab === 'LIVE' && (
          <div className="flex-1 p-6 grid grid-cols-1 md:grid-cols-3 gap-6 overflow-hidden">
             {/* ... (Reuse existing LIVE view code) ... */}
             <div className="col-span-1 md:col-span-2 flex flex-col gap-4">
              <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3 mb-2">
                 {/* ... Camera Controls ... */}
                 <div className="flex items-center gap-3">
                   <div className="relative group">
                     <select value={activeCameraId} onChange={(e) => setActiveCameraId(e.target.value)} className="appearance-none bg-slate-800 border border-slate-600 hover:border-blue-500 text-slate-200 text-sm font-medium rounded-lg pl-10 pr-10 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all cursor-pointer min-w-[240px]">
                        {CAMERAS.map((cam) => (<option key={cam.id} value={cam.id}>{cam.name} — {cam.location}</option>))}
                     </select>
                     <Camera size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500 pointer-events-none" />
                     <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none group-hover:text-blue-400" />
                   </div>
                   {crowdMode && <span className="bg-purple-500/20 text-purple-400 text-[10px] font-bold px-2 py-0.5 rounded border border-purple-500/50">CROWD MODE ON</span>}
                 </div>

                 <div className="flex items-center gap-2">
                    {!isUsingIpStream && devices.length > 0 && (
                      <div className="relative">
                        <select className="appearance-none bg-slate-800 border border-slate-600 text-slate-300 text-xs rounded px-3 py-1.5 pr-8 focus:outline-none focus:border-blue-500" onChange={(e) => setSelectedDeviceId(e.target.value || undefined)} value={selectedDeviceId || ""}>
                          <option value="">Auto Select Webcam</option>
                          {devices.map((device, key) => (<option key={key} value={device.deviceId}>{device.label || `Camera ${key + 1}`}</option>))}
                        </select>
                        <Settings className="absolute right-2 top-1.5 text-slate-500 pointer-events-none" size={12} />
                      </div>
                    )}
                    {isUsingIpStream && <button onClick={() => setIsUsingIpStream(false)} className="bg-slate-700 text-slate-300 px-3 py-1.5 rounded text-xs hover:bg-slate-600 transition-colors">Disconnect IP Stream</button>}
                    <button onClick={() => setIsScanning(!isScanning)} className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-all ${isScanning ? 'bg-red-500/20 text-red-400 border border-red-500/50' : 'bg-green-600 text-white'}`}>{isScanning ? <><Pause size={14} /> Stop Scan</> : <><Play size={14} /> Start Scan</>}</button>
                 </div>
              </div>

              <div className="relative rounded-xl overflow-hidden bg-black border border-slate-700 aspect-video shadow-2xl">
                 {/* Camera Feed Rendering (Webcam/IP/Sim) - Same as before */}
                 {isUsingIpStream ? (
                  <div className="w-full h-full relative">
                    <img ref={streamImgRef} src={ipStreamUrl} alt="IP Camera Feed" crossOrigin="anonymous" className="w-full h-full object-cover" onError={() => setCameraError(true)}/>
                    {cameraError && ( <div className="absolute inset-0 flex items-center justify-center bg-black/60"><div className="text-center p-4"><AlertTriangle className="text-red-500 mx-auto mb-2" size={32} /><p className="text-white font-bold">Stream Connection Failed</p></div></div> )}
                  </div>
                ) : !cameraError ? (
                  <Webcam key={selectedDeviceId || 'default-cam'} ref={webcamRef} audio={false} screenshotFormat="image/jpeg" className="w-full h-full object-cover" videoConstraints={getVideoConstraints()} onUserMediaError={() => setCameraError(true)} onUserMedia={onUserMedia} />
                ) : (
                  <div className="w-full h-full relative">
                    <img src={SIMULATED_IMAGES[simIndex]} alt="Simulated Feed" className="w-full h-full object-cover opacity-80"/>
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40"><div className="bg-black/60 p-4 rounded-lg backdrop-blur-sm border border-yellow-500/50 text-center"><AlertTriangle className="text-yellow-500 mx-auto mb-2" size={32} /><p className="text-yellow-500 font-bold">Camera Unavailable</p></div></div>
                  </div>
                )}
                
                {/* Overlays */}
                <div className="absolute top-4 left-4 flex gap-2">
                  <div className="bg-red-600 text-white text-xs px-2 py-1 rounded font-bold animate-pulse">{isUsingIpStream ? 'IP STREAM' : cameraError ? 'SIMULATION' : 'LIVE'}</div>
                  <div className="bg-black/50 text-white text-xs px-2 py-1 rounded font-mono border border-white/10">{resolution === '4k' ? '4K UHD' : resolution === '1080' ? '1080p FHD' : '720p HD'}</div>
                </div>

                {isScanning && (
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 md:w-64 md:h-64 border-2 border-blue-400/50 rounded-lg transition-all duration-300">
                      <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-blue-500"></div><div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-blue-500"></div><div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-blue-500"></div><div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-blue-500"></div>
                      {processing && <div className="absolute inset-0 bg-blue-500/10 animate-pulse" />}
                    </div>
                    {lastAnalysis?.detected && lastAnalysis.detections.length > 0 && (
                       <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col gap-2 items-center w-full max-w-[90%]">
                          {lastAnalysis.detections.map((detection, idx) => (
                             <div key={idx} className="bg-slate-900/90 text-white px-4 py-2 rounded-lg border border-blue-500/50 flex items-center gap-3 shadow-xl backdrop-blur-md w-max animate-in slide-in-from-bottom fade-in duration-500" style={{animationDelay: `${idx * 100}ms`}}>
                                <ScanFace className="text-blue-400 shrink-0" size={24} />
                                <div><p className="text-sm font-bold text-blue-200">{detection.studentName || 'Unknown Person'}</p><p className="text-xs text-slate-400">Match Confidence: {detection.confidence}%</p></div>
                                <CheckCircle className="text-green-500 ml-2" size={16} />
                             </div>
                          ))}
                       </div>
                    )}
                  </div>
                )}
              </div>
              
              <div className="grid grid-cols-4 gap-2 md:gap-4 mt-2">
                {CAMERAS.map(cam => (
                  <button key={cam.id} onClick={() => setActiveCameraId(cam.id)} className={`aspect-video rounded border flex items-center justify-center text-xs relative overflow-hidden group ${activeCameraId === cam.id ? 'border-blue-500 ring-1 ring-blue-500' : 'border-slate-700 hover:border-slate-500'}`}>
                     <img src={`https://picsum.photos/300/200?random=${cam.id}`} className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-opacity" />
                     <span className="relative z-10 font-bold drop-shadow-md text-center px-1">{cam.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="col-span-1 bg-slate-800 rounded-xl border border-slate-700 flex flex-col h-full overflow-hidden">
               <div className="p-4 border-b border-slate-700">
                  <h3 className="font-semibold text-slate-200">Live Feed Logs</h3>
               </div>
               <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {recentRecords.map((record) => {
                    // Update check to pass the studentId (name) to dynamic functions
                    const isLate = record.type === 'CHECK_IN' && isLateArrival(record.timestamp, record.studentId);
                    const isEarly = record.type === 'CHECK_OUT' && isEarlyDeparture(record.timestamp, record.studentId);
                    
                    return (
                    <div key={record.id} className="bg-slate-700/50 p-3 rounded-lg border border-slate-600 flex gap-3 animate-in slide-in-from-right duration-300">
                      <div className="h-10 w-10 rounded-full bg-slate-600 overflow-hidden shrink-0">
                        {record.imageUrl ? <img src={record.imageUrl} alt="scan" className="h-full w-full object-cover" /> : <Users className="h-5 w-5 m-2.5 text-slate-400" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <p className="text-sm font-medium text-white truncate">{record.studentId}</p>
                          <span className="text-[10px] text-slate-400">{record.timestamp.toLocaleTimeString([], { hour: '2-digit', minute:'2-digit' })}</span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded ${record.type === 'CHECK_IN' ? 'bg-green-500/20 text-green-400' : 'bg-orange-500/20 text-orange-400'}`}>
                              {record.type === 'CHECK_IN' ? 'IN' : 'OUT'}
                            </span>
                            {isLate && <span className="text-[10px] bg-yellow-500/20 text-yellow-400 px-1.5 py-0.5 rounded font-bold border border-yellow-500/30">LATE</span>}
                            {isEarly && <span className="text-[10px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded font-bold border border-red-500/30">EARLY</span>}
                          </div>
                          <span className="text-[10px] text-slate-500">{record.location}</span>
                        </div>
                      </div>
                    </div>
                  )})}
               </div>
            </div>
          </div>
        )}

        {/* REPORTS View */}
        {activeTab === 'REPORTS' && (
          <div className="flex-1 p-6 flex flex-col gap-6 overflow-hidden">
             {/* Report Controls ... */}
             <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-wrap gap-4 items-center justify-between shrink-0">
               <div className="flex items-center gap-4">
                 <div>
                   <label className="block text-[10px] uppercase text-slate-500 font-bold mb-1">Select Student</label>
                   <div className="relative">
                      <select value={reportStudentId} onChange={(e) => setReportStudentId(e.target.value)} className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg pl-3 pr-8 py-2 outline-none focus:border-blue-500 min-w-[200px]">
                        {students.map(s => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
                   </div>
                 </div>
                 <div className="flex items-center gap-2">
                    <button onClick={() => setReportMonth(m => m === 0 ? 11 : m - 1)} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 mt-5"><ChevronLeft size={18}/></button>
                    <div>
                      <label className="block text-[10px] uppercase text-slate-500 font-bold mb-1">Period</label>
                      <div className="bg-slate-700 border border-slate-600 px-4 py-2 rounded-lg text-sm font-medium min-w-[140px] text-center">{new Date(reportYear, reportMonth).toLocaleString('default', { month: 'long', year: 'numeric' })}</div>
                    </div>
                    <button onClick={() => setReportMonth(m => m === 11 ? 0 : m + 1)} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 mt-5"><ChevronRight size={18}/></button>
                 </div>
               </div>
               <div className="flex gap-2 text-xs">
                 <div className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700"><div className="w-2 h-2 rounded-full bg-green-500"></div> Present</div>
                 <div className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700"><div className="w-2 h-2 rounded-full bg-yellow-500"></div> Late ({startTime}+)</div>
                 <div className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700"><div className="w-2 h-2 rounded-full bg-red-500"></div> Absent</div>
               </div>
             </div>

             <div className="flex-1 flex gap-6 overflow-hidden">
                <div className="flex-1 bg-slate-800 rounded-2xl border border-slate-700 p-6 overflow-y-auto">
                   <div className="grid grid-cols-7 gap-4 mb-4 text-center">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (<div key={day} className="text-slate-500 text-sm font-bold uppercase">{day}</div>))}
                   </div>
                   <div className="grid grid-cols-7 gap-4">{renderCalendarGrid()}</div>
                </div>
                <div className="w-80 flex flex-col gap-6 shrink-0">
                   <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6">
                      <div className="text-center mb-6">
                         <div className="w-20 h-20 rounded-full bg-slate-700 mx-auto mb-3 overflow-hidden border-2 border-slate-600">
                            <img src={students.find(s => s.id === reportStudentId)?.photoUrl} className="w-full h-full object-cover" />
                         </div>
                         <h3 className="font-bold text-lg text-white">{students.find(s => s.id === reportStudentId)?.name}</h3>
                         <p className="text-slate-400 text-sm mb-1">{students.find(s => s.id === reportStudentId)?.id}</p>
                         <p className="text-slate-500 text-xs">{students.find(s => s.id === reportStudentId)?.grade} • Sec {students.find(s => s.id === reportStudentId)?.section || 'A'}</p>
                      </div>
                      <div className="space-y-4">
                         <div className="bg-slate-700/50 p-3 rounded-lg flex justify-between items-center border border-slate-600"><span className="text-slate-300 text-sm">Attendance Rate</span><span className="text-white font-bold">92%</span></div>
                         <div className="bg-slate-700/50 p-3 rounded-lg flex justify-between items-center border border-slate-600"><span className="text-slate-300 text-sm">Days Present</span><span className="text-green-400 font-bold">24</span></div>
                         <div className="bg-slate-700/50 p-3 rounded-lg flex justify-between items-center border border-slate-600"><span className="text-slate-300 text-sm">Days Late</span><span className="text-yellow-400 font-bold">3</span></div>
                         <div className="bg-slate-700/50 p-3 rounded-lg flex justify-between items-center border border-slate-600"><span className="text-slate-300 text-sm">Absences</span><span className="text-red-400 font-bold">1</span></div>
                      </div>
                   </div>
                   <button className="bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"><Download size={18} /> Export Full Report</button>
                </div>
             </div>
          </div>
        )}
        
        {/* ACADEMICS View (New) */}
        {activeTab === 'ACADEMICS' && (
           <div className="flex-1 p-6 flex gap-6 overflow-hidden">
             {/* Left Column: Classes List */}
             <div className="flex-1 bg-slate-800 rounded-2xl border border-slate-700 flex flex-col overflow-hidden">
                <div className="p-5 border-b border-slate-700 flex justify-between items-center">
                   <h3 className="font-bold text-white flex items-center gap-2"><GraduationCap className="text-blue-500" size={20}/> Academic Classes</h3>
                   <button onClick={() => setIsAddingClass(true)} className="p-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white transition-colors" title="Add Class"><Plus size={18}/></button>
                </div>
                
                {isAddingClass && (
                  <div className="p-4 bg-slate-900/50 border-b border-slate-700 animate-in slide-in-from-top-2">
                     <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={newClassName}
                          onChange={(e) => setNewClassName(e.target.value)}
                          placeholder="Class Name (e.g. 8th Grade)"
                          className="flex-1 bg-slate-800 border border-slate-600 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none"
                          autoFocus
                        />
                        <button onClick={handleCreateClass} className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-bold">Save</button>
                        <button onClick={() => setIsAddingClass(false)} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded text-xs">Cancel</button>
                     </div>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                   {classes.map(cls => (
                      <div 
                        key={cls.id}
                        onClick={() => setSelectedClassId(cls.id)}
                        className={`p-3 rounded-lg flex items-center justify-between cursor-pointer transition-colors group ${selectedClassId === cls.id ? 'bg-blue-600/20 border border-blue-500/50' : 'hover:bg-slate-700/50 border border-transparent'}`}
                      >
                         <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded bg-slate-700 flex items-center justify-center text-slate-400 font-bold text-xs">{cls.sections.length}</div>
                            <span className={`font-medium ${selectedClassId === cls.id ? 'text-blue-200' : 'text-slate-300'}`}>{cls.name}</span>
                         </div>
                         <button 
                           onClick={(e) => { e.stopPropagation(); if(window.confirm('Delete this class?')) onDeleteClass(cls.id); }}
                           className="text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity p-2"
                         >
                            <Trash2 size={16} />
                         </button>
                      </div>
                   ))}
                </div>
             </div>

             {/* Right Column: Class Configuration */}
             <div className="w-80 md:w-96 bg-slate-800 rounded-2xl border border-slate-700 flex flex-col overflow-hidden">
                <div className="p-5 border-b border-slate-700 bg-slate-900/30">
                   <h3 className="font-bold text-slate-200">Class Configuration</h3>
                   <p className="text-xs text-slate-500 mt-1">
                      {selectedClassId ? `Manage details for ${classes.find(c => c.id === selectedClassId)?.name}` : 'Select a class to manage details'}
                   </p>
                </div>

                {selectedClassId ? (
                   <>
                      {/* Schedule Configuration Section */}
                      <div className="p-4 border-b border-slate-700">
                         <h4 className="text-xs font-bold text-blue-400 uppercase mb-3 flex items-center gap-1"><Clock size={12}/> Class Schedule</h4>
                         <div className="space-y-3">
                            <div>
                               <label className="block text-[10px] text-slate-400 mb-1">Start Time (School Starts)</label>
                               <input 
                                 type="time" 
                                 value={editClassStart} 
                                 onChange={(e) => setEditClassStart(e.target.value)}
                                 className="w-full bg-slate-900 border border-slate-600 rounded p-1.5 text-xs text-white outline-none focus:border-blue-500"
                               />
                            </div>
                            <div>
                               <label className="block text-[10px] text-slate-400 mb-1">Late Cutoff Time (Marked Late After)</label>
                               <input 
                                 type="time" 
                                 value={editClassLate} 
                                 onChange={(e) => setEditClassLate(e.target.value)}
                                 className="w-full bg-slate-900 border border-slate-600 rounded p-1.5 text-xs text-white outline-none focus:border-blue-500"
                               />
                            </div>
                             <div>
                               <label className="block text-[10px] text-slate-400 mb-1">End Time (Early Departure Before)</label>
                               <input 
                                 type="time" 
                                 value={editClassEnd} 
                                 onChange={(e) => setEditClassEnd(e.target.value)}
                                 className="w-full bg-slate-900 border border-slate-600 rounded p-1.5 text-xs text-white outline-none focus:border-blue-500"
                               />
                            </div>
                            <button onClick={handleUpdateSchedule} className="w-full py-1.5 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 border border-blue-500/30 rounded text-xs font-medium transition-colors">
                               Update Schedule
                            </button>
                         </div>
                      </div>

                      {/* Sections Configuration Section */}
                      <div className="p-4 border-b border-slate-700">
                          <h4 className="text-xs font-bold text-blue-400 uppercase mb-3 flex items-center gap-1"><Users size={12}/> Sections</h4>
                         <div className="flex gap-2 mb-3">
                            <input 
                               type="text" 
                               value={newSectionName}
                               onChange={(e) => setNewSectionName(e.target.value)}
                               placeholder="New Section (e.g. E)"
                               className="flex-1 bg-slate-900 border border-slate-600 rounded px-2 py-1.5 text-xs text-white focus:border-blue-500 outline-none"
                            />
                            <button onClick={handleAddSection} className="p-1.5 bg-green-600 hover:bg-green-700 rounded text-white"><Plus size={16} /></button>
                         </div>
                      </div>

                      <div className="flex-1 overflow-y-auto p-2 space-y-1">
                         {classes.find(c => c.id === selectedClassId)?.sections.map(section => (
                            <div key={section} className="flex items-center justify-between p-2.5 bg-slate-700/30 rounded border border-slate-700">
                               <span className="text-sm font-medium text-slate-200">Section {section}</span>
                               <button onClick={() => handleDeleteSection(section)} className="text-slate-500 hover:text-red-400 p-1"><X size={14} /></button>
                            </div>
                         ))}
                         {classes.find(c => c.id === selectedClassId)?.sections.length === 0 && (
                            <p className="text-center text-slate-500 text-xs py-8">No sections defined.</p>
                         )}
                      </div>
                   </>
                ) : (
                   <div className="flex-1 flex flex-col items-center justify-center text-slate-500 p-8 text-center">
                      <GraduationCap size={48} className="mb-4 opacity-20" />
                      <p className="text-sm">Select a class from the list to view and edit its sections and schedule.</p>
                   </div>
                )}
             </div>
           </div>
        )}

        {/* Enrollment View - Updated Form */}
        {activeTab === 'ENROLLMENT' && (
          <div className="flex-1 p-6 md:p-8 flex flex-col lg:flex-row gap-6 overflow-hidden h-full">
             
             {/* 1. Student List Sidebar */}
             <div className="w-full lg:w-80 bg-slate-800 rounded-2xl border border-slate-700 flex flex-col h-full overflow-hidden shrink-0 shadow-xl">
               <div className="p-4 border-b border-slate-700 bg-slate-900/50">
                 <h3 className="font-bold text-slate-200 mb-3 flex items-center gap-2">
                   <Users size={18} className="text-blue-500" /> Students ({students.length})
                 </h3>
                 <div className="relative">
                   <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                   <input 
                    type="text" 
                    placeholder="Search name or ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:border-blue-500 outline-none placeholder-slate-400"
                   />
                 </div>
               </div>
               
               <div className="flex-1 overflow-y-auto p-2 space-y-1">
                 {filteredStudents.length === 0 ? (
                   <div className="text-center p-8 text-slate-500 text-sm">
                     No students found.
                   </div>
                 ) : (
                   filteredStudents.map(student => (
                     <button
                       key={student.id}
                       onClick={() => handleEditStudent(student)}
                       className={`w-full text-left p-3 rounded-lg flex items-center gap-3 transition-colors ${
                         editingStudentId === student.id 
                           ? 'bg-blue-600/20 border border-blue-500/50' 
                           : 'hover:bg-slate-700/50 border border-transparent'
                       }`}
                     >
                        <div className="h-10 w-10 rounded-full bg-slate-700 overflow-hidden shrink-0 border border-slate-600">
                          <img src={student.photoUrl} alt={student.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm font-medium truncate ${editingStudentId === student.id ? 'text-blue-400' : 'text-slate-200'}`}>
                            {student.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{student.grade} - {student.section || 'A'}</p>
                        </div>
                        {editingStudentId === student.id && <Edit size={14} className="text-blue-400" />}
                     </button>
                   ))
                 )}
               </div>

               <div className="p-4 border-t border-slate-700 bg-slate-900/30 text-center">
                 <button 
                   onClick={handleCancelEdit}
                   className="text-xs text-blue-400 hover:text-blue-300 font-medium"
                 >
                   + Enroll New Student
                 </button>
               </div>
             </div>

             {/* 2. Enrollment Form - UPDATED with Selects */}
             <div className="flex-1 bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-xl overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-2xl font-bold mb-1 flex items-center gap-2">
                       {editingStudentId ? (
                         <><Edit className="text-yellow-500" /> Edit Student</>
                       ) : (
                         <><UserPlus className="text-blue-500" /> Enroll New Student</>
                       )}
                    </h2>
                    <p className="text-slate-400 text-sm">
                      {editingStudentId ? 'Update student details or biometric data.' : 'Register facial biometric data for secure access.'}
                    </p>
                  </div>
                  {enrollmentSuccess && (
                     <div className="bg-green-500/20 text-green-400 px-3 py-1.5 rounded-lg border border-green-500/50 font-bold flex items-center gap-2 animate-in fade-in zoom-in text-sm">
                       <CheckCircle size={16} /> {editingStudentId ? 'Updated!' : 'Registered!'}
                     </div>
                  )}
                </div>

                <div className="space-y-5">
                   <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                      <div className="xl:col-span-2">
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Student Full Name</label>
                        <input 
                          type="text"
                          value={newStudentName}
                          onChange={(e) => setNewStudentName(e.target.value)}
                          placeholder="e.g. John Doe"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none transition-colors text-sm"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Student ID</label>
                        <input 
                          type="text"
                          value={newStudentId}
                          onChange={(e) => setNewStudentId(e.target.value)}
                          placeholder="e.g. ST-2024-XXX"
                          disabled={!!editingStudentId} 
                          className={`w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none transition-colors text-sm ${editingStudentId ? 'opacity-50 cursor-not-allowed' : ''}`}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Roll Number</label>
                         <input 
                          type="text"
                          value={newStudentRoll}
                          onChange={(e) => setNewStudentRoll(e.target.value)}
                          placeholder="e.g. 101"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none transition-colors text-sm"
                        />
                      </div>
                   </div>

                   <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Grade / Class</label>
                        <select
                          value={newStudentGrade}
                          onChange={(e) => {
                             setNewStudentGrade(e.target.value);
                             const cls = classes.find(c => c.name === e.target.value);
                             if (cls && cls.sections.length > 0) {
                               setNewStudentSection(cls.sections[0]);
                             } else {
                               setNewStudentSection('');
                             }
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none transition-colors text-sm appearance-none"
                        >
                           <option value="" disabled>Select Class</option>
                           {classes.map(c => (
                             <option key={c.id} value={c.name}>{c.name}</option>
                           ))}
                        </select>
                      </div>
                       <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Section</label>
                        <select
                          value={newStudentSection}
                          onChange={(e) => setNewStudentSection(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none transition-colors text-sm appearance-none"
                        >
                           {classes.find(c => c.name === newStudentGrade)?.sections.map(sec => (
                             <option key={sec} value={sec}>{sec}</option>
                           )) || <option value="">No Sections</option>}
                        </select>
                      </div>
                      <div className="xl:col-span-2">
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Parent Name</label>
                        <input 
                          type="text"
                          value={newStudentParent}
                          onChange={(e) => setNewStudentParent(e.target.value)}
                          placeholder="Parent or Guardian"
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:border-blue-500 outline-none transition-colors text-sm"
                        />
                      </div>
                   </div>

                   <div className="pt-6 border-t border-slate-700 flex flex-col gap-3">
                      <button 
                        onClick={handleSaveStudent}
                        disabled={!newStudentName || !newStudentId || !enrollmentImage}
                        className={`w-full py-3 rounded-xl font-bold text-base flex items-center justify-center gap-2 transition-all ${
                          !newStudentName || !newStudentId || !enrollmentImage
                            ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                            : editingStudentId 
                              ? 'bg-yellow-600 hover:bg-yellow-700 text-white shadow-lg shadow-yellow-600/20'
                              : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20'
                        }`}
                      >
                        {editingStudentId ? <><Save size={18} /> Update Student</> : <><Save size={18} /> Complete Registration</>}
                      </button>

                      {editingStudentId && (
                        <div className="flex gap-3">
                          <button 
                            onClick={handleCancelEdit}
                            className="flex-1 py-2.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-slate-700 font-medium text-sm"
                          >
                            Cancel
                          </button>
                          <button 
                            onClick={handleDeleteClick}
                            className="flex-1 py-2.5 rounded-lg border border-red-900/50 text-red-400 bg-red-900/20 hover:bg-red-900/40 font-medium text-sm flex items-center justify-center gap-2"
                          >
                            <Trash2 size={16} /> Delete Record
                          </button>
                        </div>
                      )}
                   </div>
                </div>
             </div>

             {/* 3. Face Capture (Right Column) - Same as before */}
             <div className="w-full lg:w-72 xl:w-[350px] shrink-0 flex flex-col gap-6">
                <div className="bg-slate-800 rounded-2xl p-5 border border-slate-700 shadow-xl flex-1 flex flex-col">
                   <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                     <ScanFace className="text-purple-500" /> Face Capture
                   </h3>
                   <div className="relative flex-1 bg-black rounded-xl overflow-hidden border-2 border-dashed border-slate-600 flex items-center justify-center min-h-[250px] max-h-[300px]">
                      {isCapturingEnrollment ? (<>{!enrollmentError && (<Webcam key={enrollmentDeviceId || 'enroll-cam'} ref={enrollmentWebcamRef} audio={false} screenshotFormat="image/jpeg" videoConstraints={getEnrollmentVideoConstraints()} className="absolute inset-0 w-full h-full object-cover" mirrored={mirrorEnrollment} onUserMediaError={(err) => {console.error("Enrollment Cam Component Error:", err); setEnrollmentError(true);}} onUserMedia={onUserMedia}/>)}{!enrollmentError && (<div className="absolute top-0 left-0 right-0 p-2 bg-gradient-to-b from-black/80 to-transparent flex justify-between items-start z-10"><div className="flex flex-col gap-1 w-full max-w-[70%]"><select className="bg-slate-800/80 text-white text-[10px] p-1 rounded border border-white/20 outline-none w-full" onChange={(e) => setEnrollmentDeviceId(e.target.value)} value={enrollmentDeviceId || ""}><option value="">Default / Selfie Camera</option>{devices.map((device, idx) => (<option key={idx} value={device.deviceId}>{device.label || `Camera ${idx + 1}`}</option>))}</select></div><button onClick={() => setMirrorEnrollment(!mirrorEnrollment)} className={`p-1 rounded-lg border ${mirrorEnrollment ? 'bg-blue-500/20 text-blue-400 border-blue-500/50' : 'bg-slate-800/80 text-slate-400 border-white/10'}`} title="Toggle Mirror"><FlipHorizontal size={14} /></button></div>)}{enrollmentError && (<div className="absolute inset-0 bg-slate-900 flex items-center justify-center p-4 text-center z-20"><div><AlertTriangle className="text-red-500 mx-auto mb-2" size={32} /><p className="font-bold text-white mb-1">Camera Access Denied</p><p className="text-xs text-slate-400 mb-4 max-w-[250px] mx-auto">Check address bar for blocked camera icon.</p><div className="flex gap-2 justify-center"><button onClick={() => window.location.reload()} className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg font-bold">Reload</button><button onClick={() => setIsCapturingEnrollment(false)} className="text-xs bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 rounded-lg font-medium">Close</button></div></div></div>)}{!enrollmentError && (<button onClick={handleEnrollmentCapture} className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white text-black px-6 py-2 rounded-full font-bold shadow-xl hover:scale-105 transition-transform z-10 flex items-center gap-2 text-sm"><Camera size={16} /> Capture</button>)}<button onClick={() => setIsCapturingEnrollment(false)} className="absolute top-2 right-2 text-white hover:bg-black/40 p-1 rounded-full z-10"><X size={16} /></button></>) : enrollmentImage ? (<div className="relative w-full h-full group"><img src={enrollmentImage} alt="Preview" className="w-full h-full object-cover" /><div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"><button onClick={() => {setEnrollmentImage(null); setIsCapturingEnrollment(true);}} className="bg-white text-black px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2"><RefreshCw size={14} /> Retake</button></div></div>) : (<div className="text-center p-6"><ScanFace size={40} className="text-slate-600 mx-auto mb-3" /><p className="text-slate-400 text-xs">No image selected</p></div>)}
                   </div>
                   <div className="grid grid-cols-2 gap-3 mt-4"><button onClick={startEnrollmentCamera} className="flex items-center justify-center gap-2 py-2.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-xs font-medium transition-colors"><Camera size={14} /> Webcam</button><label className="flex items-center justify-center gap-2 py-2.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-xs font-medium transition-colors cursor-pointer"><Upload size={14} /> Upload<input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" /></label></div>
                </div>
                <div className="bg-blue-900/20 border border-blue-500/20 p-4 rounded-xl"><div className="flex gap-3"><Info className="text-blue-400 shrink-0 mt-0.5" size={16} /><div className="text-xs text-blue-200"><p className="font-bold mb-1">Update Notice</p><p>Updating a student's photo will re-train the local biometric matching for that ID instantly.</p></div></div></div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminView;