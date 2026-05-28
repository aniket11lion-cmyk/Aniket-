/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, FormEvent } from 'react';
import { 
  Clock as ClockIcon, 
  Plus, 
  Trash2, 
  Edit2, 
  Bell, 
  BellOff, 
  Check, 
  X, 
  Sparkles, 
  AlertCircle, 
  VolumeX, 
  Volume2, 
  Calendar,
  Smartphone
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Task } from './types';
import { alarmAudio } from './utils/audio';

const LOCAL_STORAGE_KEY = 'my_personal_routine_tasks';

const DEFAULT_TASKS: Task[] = [
  { id: '1', name: 'Morning Zen Meditation', scheduledTime: '07:00', alarmActive: true },
  { id: '2', name: 'Rehydrate with Lemon Water', scheduledTime: '07:30', alarmActive: true },
  { id: '3', name: 'Stretch & Core Yoga', scheduledTime: '08:00', alarmActive: true },
  { id: '4', name: 'Set Goals & Read Daily News', scheduledTime: '09:00', alarmActive: false }
];

export default function App() {
  // Get initial tasks from localStorage or load default routine items
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Task[];
        if (parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Error reading localStorage tasks:', e);
    }
    return DEFAULT_TASKS;
  });

  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [taskName, setTaskName] = useState('');
  const [taskTime, setTaskTime] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  
  // Track active alarm
  const [alarmActiveTask, setAlarmActiveTask] = useState<Task | null>(null);
  
  // Testing demo countdown states
  const [testCountdown, setTestCountdown] = useState<number | null>(null);
  
  // Track audio autoplay configuration & browser interaction click
  const [audioAuthorized, setAudioAuthorized] = useState(false);

  // Keep tasks synced in a reference so our background interval ticks don't capture stale state
  const tasksRef = useRef<Task[]>(tasks);
  useEffect(() => {
    tasksRef.current = tasks;
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.error('Error writing localStorage tasks:', e);
    }
  }, [tasks]);

  // Keep track of which tasks fired alarm at which HH:MM, avoiding trigger-loops during that same minute slot
  const lastTriggeredMinRef = useRef<Record<string, string>>({});

  // Clock Ticker & Real-time Alarm Engine Checker
  useEffect(() => {
    const clockInterval = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);

      const checkHour = now.getHours().toString().padStart(2, '0');
      const checkMin = now.getMinutes().toString().padStart(2, '0');
      const timeString = `${checkHour}:${checkMin}`;

      // Run checker only if there is no current active alarm showing
      if (!alarmActiveTask) {
        const activeAlarm = tasksRef.current.find(task => {
          return (
            task.alarmActive &&
            task.scheduledTime === timeString &&
            lastTriggeredMinRef.current[task.id] !== timeString
          );
        });

        if (activeAlarm) {
          setAlarmActiveTask(activeAlarm);
          lastTriggeredMinRef.current[activeAlarm.id] = timeString;
          alarmAudio.start();
        }
      }
    }, 1000);

    return () => clearInterval(clockInterval);
  }, [alarmActiveTask]);

  // Handler for authorizing Web Audio Context (on general interface click)
  const authorizeAudio = () => {
    if (!audioAuthorized) {
      // Create a temporary gentle oscillation to wake up context safely
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const tempCtx = new AudioContextClass();
        if (tempCtx.state === 'suspended') {
          tempCtx.resume();
        }
        setAudioAuthorized(true);
      }
    }
  };

  // Chronological Task Sorter Helper
  const sortTasks = (taskList: Task[]) => {
    return [...taskList].sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
  };

  // Form submission: Add or Edit Task
  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!taskName.trim() || !taskTime) return;

    if (editingTaskId) {
      // Edit mode
      const updated = tasks.map(t => {
        if (t.id === editingTaskId) {
          return { ...t, name: taskName.trim(), scheduledTime: taskTime };
        }
        return t;
      });
      setTasks(sortTasks(updated));
      setEditingTaskId(null);
    } else {
      // Create mode
      const generatedId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 9);
      const newTask: Task = {
        id: generatedId,
        name: taskName.trim(),
        scheduledTime: taskTime,
        alarmActive: true // Default scheduled active
      };
      setTasks(sortTasks([...tasks, newTask]));
    }

    // Reset controls
    setTaskName('');
    setTaskTime('');
  };

  // Inline edit initiator
  const handleEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setTaskName(task.name);
    setTaskTime(task.scheduledTime);
    
    // Smoothly scroll to the input form context
    const formElement = document.getElementById('task-form');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Cancel current edit
  const handleCancelEdit = () => {
    setEditingTaskId(null);
    setTaskName('');
    setTaskTime('');
  };

  // Inline delete routine
  const handleDeleteTask = (taskId: string) => {
    const filtered = tasks.filter(t => t.id !== taskId);
    setTasks(filtered);
    if (editingTaskId === taskId) {
      handleCancelEdit();
    }
  };

  // Alarm Toggle Control
  const handleToggleAlarm = (taskId: string) => {
    const updated = tasks.map(t => {
      if (t.id === taskId) {
        return { ...t, alarmActive: !t.alarmActive };
      }
      return t;
    });
    setTasks(updated);
  };

  // Initiates an instant 3-second demo countdown to check overlay and chime
  const handleInstantDemo = () => {
    if (testCountdown !== null) return;
    authorizeAudio();
    let currentCountdown = 3;
    setTestCountdown(currentCountdown);

    const interval = setInterval(() => {
      currentCountdown -= 1;
      if (currentCountdown <= 0) {
        clearInterval(interval);
        setTestCountdown(null);
        
        // Trigger a simulated overlay
        const demoTask: Task = {
          id: 'demo-task-id',
          name: 'Demo Alarm Trigger (Water Alert ⏰)',
          scheduledTime: currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
          alarmActive: true
        };
        setAlarmActiveTask(demoTask);
        alarmAudio.start();
      } else {
        setTestCountdown(currentCountdown);
      }
    }, 1000);
  };

  // Dismiss currently ringing alarm overlay
  const handleDismissAlarm = () => {
    alarmAudio.stop();
    setAlarmActiveTask(null);
  };

  // Formatter for Clock
  const hourString = currentTime.getHours().toString().padStart(2, '0');
  const minuteString = currentTime.getMinutes().toString().padStart(2, '0');
  const secondString = currentTime.getSeconds().toString().padStart(2, '0');
  const dateFormattedStrap = currentTime.toLocaleDateString('en-US', { 
    weekday: 'long', 
    month: 'short', 
    day: 'numeric' 
  });

  return (
    <div 
      onClick={authorizeAudio}
      className="min-h-screen bg-[#070707] flex items-center justify-center p-0 lg:p-8 text-white overflow-x-hidden font-sans select-none"
    >
      {/* Geometric Balance Main Container */}
      <div 
        id="geometric-frame" 
        className="w-full max-w-5xl lg:min-h-[760px] bg-[#121212] text-white flex flex-col lg:flex-row overflow-hidden font-sans border-0 lg:border-8 lg:border-[#1f1f1f] relative lg:rounded-3xl shadow-2xl"
      >
        {/* Left Column Section: Clock & Completion Tracking Panel */}
        <div className="w-full lg:w-1/3 border-b lg:border-b-0 lg:border-r border-[#1f1f1f] flex flex-col p-8 lg:p-12 justify-between bg-[#0e0e0e] space-y-8 lg:space-y-0">
          <div>
            <h1 className="text-[#00adb5] text-[10px] uppercase tracking-[0.6em] font-black mb-2 lg:mb-6">
              Deepasha's Routine
            </h1>
            <h2 className="text-4xl lg:text-5xl font-light leading-[1.1] tracking-tight text-white/90">
              Precision<br/>
              <span className="font-bold text-white">Discipline</span><br/>
              Result.
            </h2>
          </div>

          {/* Time & Digital Display Card */}
          <div className="flex flex-col items-center py-6 lg:py-10">
            <div className="text-6xl lg:text-[100px] font-mono font-bold leading-none text-[#00adb5] tracking-tighter drop-shadow-[0_0_20px_rgba(0,173,181,0.3)] flex items-baseline">
              <span>{hourString}:{minuteString}</span>
              <span className="opacity-40 text-2xl lg:text-3xl ml-2 font-light">{secondString}</span>
            </div>
            <div className="text-xs uppercase tracking-widest text-white/40 mt-4 flex items-center gap-1.5 font-mono">
              <Calendar className="w-3.5 h-3.5 text-[#00adb5]" />
              {dateFormattedStrap}
            </div>
          </div>

          {/* Core Dynamic Daily Completion Block */}
          <div className="bg-[#1f1f1f] p-6 rounded-2xl border border-white/5 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <div className="text-[10px] uppercase text-[#9e9e9e] font-bold tracking-widest">
                Daily Completion
              </div>
              <div className="text-[#00adb5] font-mono font-bold">
                {Math.round((tasks.filter(t => t.alarmActive).length / (tasks.length || 1)) * 100)}%
              </div>
            </div>
            <div className="flex gap-2 mb-4">
              {Array.from({ length: 4 }).map((_, idx) => {
                const percentage = (tasks.filter(t => t.alarmActive).length / (tasks.length || 1)) * 100;
                const activeTicks = Math.ceil((percentage / 100) * 4);
                return (
                  <div 
                    key={idx} 
                    className={`h-1.5 flex-1 rounded-full ${idx < activeTicks ? 'bg-[#00adb5]' : 'bg-[#333]'}`} 
                  />
                );
              })}
            </div>
            <p className="text-xs text-white/60">
              {tasks.filter(t => t.alarmActive).length} of {tasks.length} routine tasks armed & active
            </p>
          </div>
        </div>

        {/* Right Main Split: Task creation panel and interactive routine timeline list */}
        <div className="flex-1 flex flex-col bg-[#121212]">
          
          {/* Top block: Creative workspace fields */}
          <div className="p-8 lg:p-12 border-b border-[#1f1f1f] bg-[#181818]">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-1.5 h-8 bg-[#00adb5]"></div>
                <h3 className="text-xl lg:text-2xl font-bold tracking-tight">
                  {editingTaskId ? 'Edit Selected Routine' : 'Create Task'}
                </h3>
              </div>

              {/* Autoplay authorization badge */}
              <div 
                className="bg-[#1f1f1f] py-1.5 px-3 rounded-xl border border-white/5 text-[11px] font-mono flex items-center gap-1.5 cursor-pointer hover:bg-[#2a2a2a] transition-all"
                onClick={() => authorizeAudio()}
              >
                {audioAuthorized ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#00adb5]" />
                    <span className="text-emerald-400">Audio Ready</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
                    <span className="text-zinc-400 animate-pulse">Click for Audio</span>
                  </>
                )}
              </div>
            </div>

            <form id="task-form" onSubmit={handleFormSubmit} className="grid grid-cols-12 gap-5">
              <div className="col-span-12 md:col-span-6">
                <label htmlFor="input-task-name" className="block text-[9px] uppercase tracking-[0.3em] text-[#9e9e9e] font-bold mb-2">
                  Task Description
                </label>
                <input 
                  id="input-task-name"
                  type="text" 
                  required
                  placeholder="e.g. Workout Session" 
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  className="w-full bg-[#121212] border border-[#333] p-4 rounded-xl focus:border-[#00adb5] outline-none text-white transition-all text-sm"
                />
              </div>

              <div className="col-span-12 md:col-span-3">
                <label htmlFor="input-task-time" className="block text-[9px] uppercase tracking-[0.3em] text-[#9e9e9e] font-bold mb-2">
                  Scheduled Time
                </label>
                <input 
                  id="input-task-time"
                  type="time" 
                  required
                  value={taskTime}
                  onChange={(e) => setTaskTime(e.target.value)}
                  className="w-full bg-[#121212] border border-[#333] p-4 rounded-xl focus:border-[#00adb5] outline-none text-white cursor-pointer transition-all text-sm font-mono min-h-[50px] md:min-h-0"
                />
              </div>

              <div className="col-span-12 md:col-span-3 flex items-end gap-2">
                {editingTaskId ? (
                  <div className="grid grid-cols-2 gap-2 w-full">
                    <button
                      id="btn-cancel-edit"
                      type="button"
                      onClick={handleCancelEdit}
                      className="w-full h-[50px] bg-zinc-800 hover:bg-zinc-750 text-zinc-300 font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1 border border-zinc-750"
                    >
                      Cancel
                    </button>
                    <button
                      id="btn-add-task"
                      type="submit"
                      className="w-full h-[50px] bg-[#00adb5] text-[#121212] font-black rounded-xl hover:brightness-110 active:scale-[0.98] transition-all uppercase tracking-widest text-[10px] shadow-[0_10px_20px_rgba(0,173,181,0.15)]"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <button 
                    id="btn-add-task"
                    type="submit"
                    className="w-full h-[50px] bg-[#00adb5] text-[#121212] font-black rounded-xl hover:brightness-110 active:scale-[0.98] transition-all uppercase tracking-widest text-[10px] shadow-[0_10px_20px_rgba(0,173,181,0.15)]"
                  >
                    Add Task
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Bottom View Panel: Scrollable list items formatted beautifully with gradient accent */}
          <div className="flex-1 p-8 lg:p-12 space-y-4 bg-gradient-to-b from-[#121212] to-[#0a0a0a] overflow-y-auto max-h-[460px] lg:max-h-[550px]">
            {tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-6 bg-[#1f1f1f]/50 rounded-2xl border border-white/5 border-dashed text-center">
                <BellOff className="w-10 h-10 text-zinc-650 mb-3" />
                <h3 className="text-md font-bold text-white/80">Timeline is quiet</h3>
                <p className="text-xs text-white/50 max-w-sm mt-1">
                  Schedule some task activities with time triggers to construct your balanced daily target workflow.
                </p>
                <button
                  type="button"
                  onClick={() => setTasks(DEFAULT_TASKS)}
                  className="mt-5 py-2 px-4 bg-[#1f1f1f] hover:bg-zinc-805 text-xs font-mono text-[#00adb5] rounded-xl border border-white/10 transition-colors"
                >
                  Retrieve Default Timeline
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence initial={false}>
                  {tasks.map((task) => (
                    <motion.div
                      key={task.id}
                      id={`task-card-${task.id}`}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 rounded-2xl border transition-all duration-300 relative overflow-hidden gap-4 ${
                        task.alarmActive 
                          ? 'bg-[#1f1f1f] border-2 border-[#00adb5] shadow-[0_0_30px_rgba(0,173,181,0.06)]'
                          : 'bg-[#1f1f1f]/60 border border-white/5 opacity-60'
                      }`}
                    >
                      {/* Left Block info with big bold hours */}
                      <div className="flex items-center gap-6 sm:gap-8 flex-1 min-w-0">
                        <div className={`text-3xl font-mono font-bold tracking-tight leading-none shrink-0 ${
                          task.alarmActive ? 'text-[#00adb5]' : 'text-white/40'
                        }`}>
                          {task.scheduledTime}
                        </div>
                        
                        <div className="min-w-0 flex-1">
                          <p className="text-lg font-bold text-white truncate mb-0.5">
                            {task.name}
                          </p>
                          <div className="text-[10px] uppercase font-black tracking-widest">
                            {task.alarmActive ? (
                              <span className="text-[#00adb5] flex items-center gap-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#00adb5] animate-pulse" />
                                Active & Trigger Armed
                              </span>
                            ) : (
                              <span className="text-white/40 flex items-center gap-1">
                                <span className="h-1.5 w-1.5 rounded-full bg-zinc-650" />
                                Silent mode
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right Block switches & triggers */}
                      <div className="flex items-center gap-6 self-stretch sm:self-auto justify-between sm:justify-end border-t sm:border-t-0 border-white/5 pt-3 sm:pt-0 shrink-0">
                        
                        {/* Alarm Toggle Button (Pill toggle from the mock theme) */}
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] uppercase font-bold tracking-widest text-white/40 font-mono">
                            Alert
                          </span>
                          <button
                            id={`btn-toggle-${task.id}`}
                            type="button"
                            onClick={() => handleToggleAlarm(task.id)}
                            className={`w-12 h-6 rounded-full relative p-1 cursor-pointer transition-colors duration-300 focus:outline-none ${
                              task.alarmActive ? 'bg-[#00adb5]' : 'bg-[#333]'
                            }`}
                            aria-label={`Toggle alarm for ${task.name}`}
                          >
                            <div className={`w-4 h-4 bg-white rounded-full transition-all ${
                              task.alarmActive 
                                ? 'translate-x-6 shadow-[0_0_8px_rgba(0,173,181,1)]' 
                                : 'translate-x-0'
                            }`} />
                          </button>
                        </div>

                        {/* Edit & Delete Action Buttons */}
                        <div className="flex gap-4 text-xs font-mono text-white/40">
                          <button
                            id={`btn-edit-${task.id}`}
                            type="button"
                            onClick={() => handleEditTask(task)}
                            className="hover:text-white transition-colors cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            id={`btn-delete-${task.id}`}
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            className="hover:text-red-500 transition-colors cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}

            {/* Aesthetic Guideline box */}
            <div className="pt-6 border-t border-[#1f1f1f] flex flex-col sm:flex-row justify-between items-center gap-4">
              <p className="text-[#333] text-[10px] uppercase tracking-widest text-center sm:text-left">
                Keep the window background active to ensure precise chime responses
              </p>
              
              {/* Demo test button from the layout design */}
              <button
                id="btn-instant-demo"
                type="button"
                onClick={handleInstantDemo}
                disabled={testCountdown !== null}
                className="py-2 px-4 rounded-xl text-[10px] font-bold font-mono tracking-widest uppercase transition-all bg-[#1e1e1e] hover:bg-[#252525] border border-[#333] text-[#00adb5]"
              >
                {testCountdown !== null ? `Triggering in ${testCountdown}s` : 'Instant Test Trigger'}
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Embedded High-Priority Real-Time Full-Screen Alarm Warning Overlay (Theme Color: #FF2E63) */}
      <AnimatePresence>
        {alarmActiveTask && (
          <motion.div
            id="alarm-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-[#FF2E63] flex flex-col items-center justify-center z-50 p-6 select-none"
          >
            <div className="text-[120px] lg:text-[160px] mb-6 drop-shadow-2xl animate-bounce">
              🚨
            </div>
            
            <h2 className="text-4xl sm:text-6xl lg:text-7xl font-black uppercase mb-4 text-white tracking-tighter text-center">
              Time for Routine!
            </h2>
            
            <p className="text-xl sm:text-2xl lg:text-3xl mb-12 lg:mb-16 text-white font-medium text-center max-w-xl px-4 leading-relaxed">
              <span className="bg-black/20 px-4 py-2 rounded-xl border border-white/10 filter drop-shadow-lg">
                {alarmActiveTask.name}
              </span>{' '}
              is starting now
            </p>

            <button
              id="btn-dismiss-alarm"
              onClick={handleDismissAlarm}
              className="px-16 sm:px-24 py-5 sm:py-8 bg-white text-[#FF2E63] font-black text-2xl sm:text-4xl rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-2xl uppercase tracking-widest cursor-pointer"
            >
              Dismiss
            </button>

            <div className="absolute bottom-10 text-white/50 uppercase tracking-[0.5em] text-xs sm:text-sm animate-pulse font-mono">
              Looping Digital watch Alarm Active
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
