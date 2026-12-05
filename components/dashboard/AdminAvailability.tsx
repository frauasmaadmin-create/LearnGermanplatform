import React, { useState, useEffect, useRef } from 'react';
import { Save, Loader2, Info, ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import { Language } from '@/lib/translations';
import { supabase } from '@/lib/supabase';
import { getOneOnOneSettings, updateOneOnOneSettings } from '@/app/actions/admin';
import { 
  format, addWeeks, subWeeks, startOfWeek, endOfWeek, 
  startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, 
  isSameDay, isToday, addMonths, subMonths, isWithinInterval
} from 'date-fns';

interface AdminAvailabilityProps {
  lang: Language;
}

type TimeSlot = {
  id: string;
  dayOfWeek: number;
  startMins: number;
  endMins: number;
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const START_HOUR = 1;
const END_HOUR = 23;
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => i + START_HOUR);
const PIXELS_PER_HOUR = 60;
const PIXELS_PER_MINUTE = PIXELS_PER_HOUR / 60;
const SNAP_MINUTES = 30;

function timeToMinutes(timeStr: string) {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(mins: number) {
  const h = Math.floor(mins / 60);
  const m = Math.floor(mins % 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

function formatTimeDisplay(mins: number) {
  const h = Math.floor(mins / 60);
  const m = Math.floor(mins % 60);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${m.toString().padStart(2, '0')} ${ampm}`;
}

export default function AdminAvailability({ lang }: AdminAvailabilityProps) {
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState(false);
  const [duration, setDuration] = useState(45);
  const [price, setPrice] = useState(25);
  const [currency, setCurrency] = useState('€');
  const [isCustomCurrency, setIsCustomCurrency] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsSavedMessage, setSettingsSavedMessage] = useState(false);
  
  // === GLOBAL DATE STATE EXPLANATION ===
  // 1. `selectedDate` is our central source of truth for the currently viewed week.
  // When a user clicks a day in the mini-calendar, or uses the < / > / Today buttons,
  // we update this state. By default, it starts as the current real-world date and time.
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  
  // 2. `currentMonthDate` controls which month is currently visible in the *left sidebar mini-calendar*.
  // This allows the user to click the mini-calendar's < / > buttons to look ahead to next month's dates
  // WITHOUT instantly jumping the main weekly grid to next month. They only jump when they click a specific date.
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(startOfMonth(new Date()));

  // 3. Derived State: The start and end of the currently viewed week in the main grid.
  // Whenever `selectedDate` changes (from mini-calendar or top nav), this automatically recalculates!
  const currentWeekStart = startOfWeek(selectedDate, { weekStartsOn: 0 });
  const currentWeekEnd = endOfWeek(selectedDate, { weekStartsOn: 0 });
  const weekDates = eachDayOfInterval({ start: currentWeekStart, end: currentWeekEnd });

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, []);
  const currentMins = now.getHours() * 60 + now.getMinutes();

  const fetchAvailability = async () => {
    try {
      const [availRes, settingsRes] = await Promise.all([
        supabase.from('teacher_availability').select('*'),
        getOneOnOneSettings()
      ]);
      
      if (availRes.error) throw availRes.error;
      
      if (settingsRes.success) {
        setDuration(settingsRes.duration);
        setPrice(settingsRes.price);
        if (settingsRes.currency) {
          setCurrency(settingsRes.currency);
          const standardCurrencies = ['€', 'DA', '$', '£', 'CHF', 'MAD', 'TND', 'CAD'];
          if (!standardCurrencies.includes(settingsRes.currency)) {
            setIsCustomCurrency(true);
          }
        }
      }
      
      if (availRes.data && availRes.data.length > 0) {
        const loadedSlots: TimeSlot[] = availRes.data.map((row: any, i: number) => ({
          id: `slot-${i}-${Math.random().toString(36).substr(2, 9)}`,
          dayOfWeek: DAY_NAMES.indexOf(row.day_of_week),
          startMins: timeToMinutes(row.start_time),
          endMins: timeToMinutes(row.end_time)
        })).filter((s: TimeSlot) => s.dayOfWeek !== -1);
        setSlots(loadedSlots);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAvailability();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveSettings = async () => {
    setSettingsSaving(true);
    try {
      const trimmedCurrency = currency.trim() || '€';
      const res = await updateOneOnOneSettings(duration, price, trimmedCurrency);
      if (!res.success) throw new Error(res.error);
      
      setSettingsSavedMessage(true);
      setTimeout(() => setSettingsSavedMessage(false), 3000);
    } catch (err) {
      console.error('Error saving settings:', err);
      alert(lang === 'fr' ? 'Échec de l\'enregistrement des paramètres.' : 'Failed to save settings.');
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await supabase.from('teacher_availability').delete().neq('day_of_week', 'impossible_value');
      
      const rowsToInsert = slots.map(slot => ({
        day_of_week: DAY_NAMES[slot.dayOfWeek],
        start_time: minutesToTime(slot.startMins),
        end_time: minutesToTime(slot.endMins)
      }));

      if (rowsToInsert.length > 0) {
        const { error } = await supabase.from('teacher_availability').insert(rowsToInsert);
        if (error) throw error;
      }
      
      setSavedMessage(true);
      setTimeout(() => setSavedMessage(false), 3000);
    } catch (err) {
      console.error('Error saving availability:', err);
      alert('Failed to save availability.');
    } finally {
      setSaving(false);
    }
  };

  const [dragState, setDragState] = useState<{
    type: 'create' | 'move' | 'resize';
    slotId?: string;
    dayOfWeek: number;
    startY: number;
    initialStartMins?: number;
    initialEndMins?: number;
  } | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);

  const getMinsFromMouseY = (clientY: number) => {
    if (!gridRef.current) return 0;
    const rect = gridRef.current.getBoundingClientRect();
    const y = clientY - rect.top;
    const mins = START_HOUR * 60 + (y / PIXELS_PER_MINUTE);
    return Math.max(START_HOUR * 60, Math.min(END_HOUR * 60, mins));
  };

  const snap = (mins: number) => Math.round(mins / SNAP_MINUTES) * SNAP_MINUTES;

  const handleGridMouseDown = (e: React.MouseEvent, dayIndex: number) => {
    if (e.button !== 0) return; 
    if ((e.target as HTMLElement).closest('.time-slot')) return;

    const mins = snap(getMinsFromMouseY(e.clientY));
    const newSlot: TimeSlot = {
      id: `new-${Math.random().toString(36).substr(2, 9)}`,
      dayOfWeek: dayIndex,
      startMins: mins,
      endMins: mins + SNAP_MINUTES,
    };
    
    setSlots([...slots, newSlot]);
    setDragState({
      type: 'create',
      slotId: newSlot.id,
      dayOfWeek: dayIndex,
      startY: e.clientY,
    });
  };

  const handleEventMouseDown = (e: React.MouseEvent, slot: TimeSlot, type: 'move' | 'resize') => {
    e.stopPropagation();
    if (e.button !== 0) return;
    setDragState({
      type,
      slotId: slot.id,
      dayOfWeek: slot.dayOfWeek,
      startY: e.clientY,
      initialStartMins: slot.startMins,
      initialEndMins: slot.endMins
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragState) return;

    const currentMins = getMinsFromMouseY(e.clientY);
    const deltaMins = currentMins - getMinsFromMouseY(dragState.startY);
    const snappedDelta = Math.round(deltaMins / SNAP_MINUTES) * SNAP_MINUTES;

    setSlots(prevSlots => prevSlots.map(slot => {
      if (slot.id !== dragState.slotId) return slot;

      if (dragState.type === 'create' || dragState.type === 'resize') {
        let newEnd = Math.max(slot.startMins + SNAP_MINUTES, snap(currentMins));
        if (newEnd > END_HOUR * 60) newEnd = END_HOUR * 60;
        return { ...slot, endMins: newEnd };
      } 
      else if (dragState.type === 'move' && dragState.initialStartMins !== undefined && dragState.initialEndMins !== undefined) {
        const duration = dragState.initialEndMins - dragState.initialStartMins;
        let newStart = dragState.initialStartMins + snappedDelta;
        let newEnd = newStart + duration;

        if (newStart < START_HOUR * 60) {
          newStart = START_HOUR * 60;
          newEnd = newStart + duration;
        }
        if (newEnd > END_HOUR * 60) {
          newEnd = END_HOUR * 60;
          newStart = newEnd - duration;
        }

        return { ...slot, startMins: newStart, endMins: newEnd };
      }
      return slot;
    }));
  };

  const handleMouseUp = () => {
    if (dragState) {
      setDragState(null);
    }
  };

  const handleDeleteSlot = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSlots(slots.filter(s => s.id !== id));
  };

  // === MINI CALENDAR LOGIC ===
  // Calculate the days to display in the mini calendar based on `currentMonthDate`.
  const monthStart = startOfMonth(currentMonthDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 0 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const miniCalendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const goToPreviousMonth = () => setCurrentMonthDate(subMonths(currentMonthDate, 1));
  const goToNextMonth = () => setCurrentMonthDate(addMonths(currentMonthDate, 1));
  
  // === TOP NAVIGATION HANDLERS ===
  // When < is clicked, we subtract 1 week from the current selectedDate.
  // We also sync the mini-calendar to ensure it displays the new month if we crossed over.
  const goToPreviousWeek = () => {
    const newDate = subWeeks(selectedDate, 1);
    setSelectedDate(newDate);
    setCurrentMonthDate(startOfMonth(newDate));
  };
  const goToNextWeek = () => {
    const newDate = addWeeks(selectedDate, 1);
    setSelectedDate(newDate);
    setCurrentMonthDate(startOfMonth(newDate));
  };
  const goToToday = () => {
    const today = new Date();
    setSelectedDate(today);
    setCurrentMonthDate(startOfMonth(today));
  };

  if (loading) {
    return <div className="p-8 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-blue-600" /></div>;
  }

  return (
    <div className="space-y-6" onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">{lang === 'fr' ? 'Configurer la Disponibilité' : 'Set Up Availability'}</h2>
          <p className="text-slate-600 mt-1 flex items-center gap-1.5">
            <Info className="w-4 h-4" />
            {lang === 'fr' ? 'Gérer votre emploi du temps et les paramètres de cours.' : 'Manage your teaching schedule and class settings.'}
          </p>
        </div>
      </div>
      
      {/* Settings Panel */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 lg:p-6">
        <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Settings className="w-5 h-5 text-blue-600" />
          {lang === 'fr' ? 'Paramètres de session 1:1' : '1:1 Session Settings'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 items-end">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{lang === 'fr' ? 'Durée de session (minutes)' : 'Session Duration (minutes)'}</label>
            <input 
              type="number" 
              min="15" 
              step="15"
              value={duration}
              onChange={(e) => setDuration(parseInt(e.target.value) || 45)}
              className="w-full rounded-lg border-slate-300 focus:border-blue-500 focus:ring-blue-500" 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{lang === 'fr' ? 'Devise' : 'Currency'}</label>
            <div className="flex gap-2">
              <select
                value={isCustomCurrency ? 'custom' : currency}
                onChange={(e) => {
                  if (e.target.value === 'custom') {
                    setIsCustomCurrency(true);
                  } else {
                    setIsCustomCurrency(false);
                    setCurrency(e.target.value);
                  }
                }}
                className="w-full rounded-lg border-slate-300 focus:border-blue-500 focus:ring-blue-500 bg-white"
              >
                <option value="€">€ (EUR)</option>
                <option value="DA">DA (DZD - Dinar)</option>
                <option value="$">$ (USD)</option>
                <option value="£">£ (GBP)</option>
                <option value="CHF">CHF</option>
                <option value="MAD">MAD</option>
                <option value="TND">TND</option>
                <option value="CAD">CAD</option>
                <option value="custom">{lang === 'fr' ? 'Autre devise...' : 'Custom currency...'}</option>
              </select>
              {isCustomCurrency && (
                <input
                  type="text"
                  maxLength={6}
                  placeholder={lang === 'fr' ? 'Ex: DZD' : 'e.g. DZD'}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-24 rounded-lg border-slate-300 focus:border-blue-500 focus:ring-blue-500 font-medium text-center uppercase"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {lang === 'fr' ? `Prix par session (${currency})` : `Price per Session (${currency})`}
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-medium text-sm pointer-events-none">
                {currency}
              </span>
              <input 
                type="number" 
                min="0"
                value={price}
                onChange={(e) => setPrice(parseInt(e.target.value) || 0)}
                style={{ paddingLeft: `${Math.max(2, (currency.length * 0.65) + 1.2)}rem` }}
                className="w-full rounded-lg border-slate-300 focus:border-blue-500 focus:ring-blue-500" 
              />
            </div>
          </div>

          <div>
            <button 
              onClick={handleSaveSettings}
              disabled={settingsSaving}
              className="w-full inline-flex items-center justify-center rounded-lg bg-slate-800 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-700 transition-colors disabled:opacity-70"
            >
              {settingsSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              {settingsSavedMessage 
                ? (lang === 'fr' ? 'Paramètres enregistrés !' : 'Saved successfully!') 
                : (lang === 'fr' ? 'Enregistrer les paramètres' : 'Save Settings')}
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-8">
        <div>
          <h3 className="text-xl font-bold text-slate-800">{lang === 'fr' ? 'Emploi du temps hebdomadaire' : 'Weekly Schedule'}</h3>
          <p className="text-slate-600 mt-1 flex items-center gap-1.5 text-sm">
            {lang === 'fr' ? 'Cliquez et faites glisser sur le calendrier pour créer ou redimensionner votre disponibilité récurrente hebdomadaire.' : 'Click and drag on the calendar to create or resize your weekly recurring availability.'}
          </p>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors disabled:opacity-70"
        >
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          {savedMessage 
            ? (lang === 'fr' ? 'Disponibilité enregistrée !' : 'Saved successfully!') 
            : (lang === 'fr' ? 'Enregistrer la disponibilité' : 'Save Availability')}
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 h-[800px] items-start">
        <div className="w-full lg:w-72 shrink-0 bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">
              {format(currentMonthDate, 'MMMM yyyy')}
            </h3>
            <div className="flex gap-1">
              <button onClick={goToPreviousMonth} className="p-1 rounded hover:bg-slate-100 text-slate-600">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button onClick={goToNextMonth} className="p-1 rounded hover:bg-slate-100 text-slate-600">
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-7 gap-y-2 text-center text-xs mb-2">
            {SHORT_DAY_NAMES.map(day => (
              <div key={day} className="font-medium text-slate-400">{day[0]}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1 relative z-10">
            {miniCalendarDays.map((day) => {
              const isCurrentMonth = isSameMonth(day, currentMonthDate);
              const isSelectedWeek = isWithinInterval(day, { start: currentWeekStart, end: currentWeekEnd });
              const isDayToday = isToday(day);
              const isSelectedDay = isSameDay(day, selectedDate);
              
              return (
                <div key={day.toISOString()} className="relative flex justify-center py-1">
                  {isSelectedWeek && (
                    <div className={`absolute inset-y-0 w-full bg-blue-50 -z-10 
                      ${day.getDay() === 0 ? 'rounded-l-full' : ''} 
                      ${day.getDay() === 6 ? 'rounded-r-full' : ''}
                    `} />
                  )}
                  <button
                    onClick={() => setSelectedDate(day)}
                    className={`w-7 h-7 flex items-center justify-center rounded-full text-sm transition-colors
                      ${isDayToday ? 'bg-blue-600 text-white font-bold' : ''}
                      ${!isDayToday && isSelectedDay ? 'bg-blue-100 text-blue-700 font-semibold' : ''}
                      ${!isDayToday && !isSelectedDay && !isCurrentMonth ? 'text-slate-300' : ''}
                      ${!isDayToday && !isSelectedDay && isCurrentMonth ? 'text-slate-700 hover:bg-slate-100' : ''}
                    `}
                  >
                    {format(day, 'd')}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Summary Box */}
          <div className="mt-6 border-t border-slate-200 pt-5">
            <h4 className="font-semibold text-slate-800 mb-3 text-sm">{lang === 'fr' ? 'Disponibilité' : 'Availability'}</h4>
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
              {DAY_NAMES.map((dayName, dayIndex) => {
                const daySlots = slots.filter(s => s.dayOfWeek === dayIndex).sort((a, b) => a.startMins - b.startMins);
                if (daySlots.length === 0) return null;
                return (
                  <div key={dayName} className="text-sm">
                    <span className="font-medium text-slate-700 block mb-1">{dayName}, {format(weekDates[dayIndex], 'MMM d, yyyy')}</span>
                    <ul className="space-y-1.5">
                      {daySlots.map(slot => (
                        <li key={slot.id} className="text-slate-500 flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-blue-400"></div>
                          {formatTimeDisplay(slot.startMins)} - {formatTimeDisplay(slot.endMins)}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              {slots.length === 0 && (
                <p className="text-sm text-slate-400 italic">{lang === 'fr' ? 'Aucune disponibilité définie.' : 'No availability set.'}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 w-full bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-full overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-4">
              <button 
                onClick={goToToday}
                className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors bg-white shadow-sm"
              >
                Today
              </button>
              <div className="flex items-center gap-1">
                <button onClick={goToPreviousWeek} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button onClick={goToNextWeek} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors">
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
              <h2 className="text-xl font-semibold text-slate-800 ml-2">
                {format(currentWeekStart, 'MMMM yyyy')}
              </h2>
            </div>
          </div>

          <div className="flex border-b border-slate-200 bg-white">
            <div className="w-20 shrink-0 border-r border-slate-200 flex flex-col items-center justify-end pb-2 text-[10px] font-medium text-slate-400">
              GMT+01
            </div>
            <div className="flex-1 grid grid-cols-7">
              {weekDates.map((date, idx) => {
                const isDayToday = isToday(date);
                return (
                  <div key={idx} className="flex flex-col items-center justify-center py-3 border-r border-slate-200 last:border-r-0">
                    <span className={`text-xs font-semibold mb-1 ${isDayToday ? 'text-blue-600' : 'text-slate-500'}`}>
                      {SHORT_DAY_NAMES[date.getDay()]}
                    </span>
                    <div className={`w-8 h-8 flex items-center justify-center rounded-full text-lg ${isDayToday ? 'bg-blue-600 text-white font-bold' : 'text-slate-700'}`}>
                      {format(date, 'd')}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto bg-white" style={{ scrollBehavior: 'smooth' }}>
            <div className="flex relative" ref={gridRef}>
              
              <div className="w-20 shrink-0 border-r border-slate-200 bg-white relative z-20">
                {HOURS.map((hour) => (
                  <div key={hour} className="relative text-right pr-3" style={{ height: PIXELS_PER_HOUR }}>
                    <span className="absolute -top-2.5 right-3 text-xs font-medium text-slate-400">
                      {hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex-1 grid grid-cols-7 relative bg-white">
                <div className="absolute inset-0 pointer-events-none flex flex-col">
                  {HOURS.map((hour) => (
                    <div key={hour} className="border-b border-slate-100" style={{ height: PIXELS_PER_HOUR }} />
                  ))}
                </div>

                {Array.from({ length: 7 }).map((_, dayIndex) => {
                  const daySlots = slots.filter(s => s.dayOfWeek === dayIndex);
                  const columnDate = weekDates[dayIndex];
                  const isDayToday = isToday(columnDate);
                  const showCurrentTime = isDayToday && currentMins >= START_HOUR * 60 && currentMins <= END_HOUR * 60;
                  
                  return (
                    <div 
                      key={dayIndex} 
                      className="relative border-r border-slate-100 last:border-r-0 h-full cursor-crosshair group hover:bg-blue-50/10"
                      onMouseDown={(e) => handleGridMouseDown(e, dayIndex)}
                    >
                      {daySlots.map(slot => {
                        const top = (slot.startMins - START_HOUR * 60) * PIXELS_PER_MINUTE;
                        const height = (slot.endMins - slot.startMins) * PIXELS_PER_MINUTE;
                        const isDragging = dragState?.slotId === slot.id;
                        
                        return (
                          <div
                            key={slot.id}
                            className={`time-slot absolute left-1 right-1 rounded-md bg-blue-100 border border-blue-300 text-blue-700 overflow-hidden shadow-sm transition-shadow hover:shadow-md ${isDragging ? 'z-30 opacity-90 cursor-grabbing' : 'z-10 cursor-grab'}`}
                            style={{ top: `${top}px`, height: `${height}px` }}
                            onMouseDown={(e) => handleEventMouseDown(e, slot, 'move')}
                          >
                            <div className="px-2 py-1 flex flex-col h-full relative">
                              <span className="text-xs font-semibold leading-tight">{lang === 'fr' ? 'Disponible' : 'Available'}</span>
                              <span className="text-[10px] opacity-80 leading-tight">
                                {formatTimeDisplay(slot.startMins)} - {formatTimeDisplay(slot.endMins)}
                              </span>
                              
                              <button 
                                onMouseDown={(e) => handleDeleteSlot(slot.id, e)}
                                className="absolute top-1 right-1 w-5 h-5 flex items-center justify-center rounded-full bg-blue-200/50 hover:bg-red-100 hover:text-red-600 transition-colors"
                              >
                                <span className="sr-only">Delete</span>
                                &times;
                              </button>

                              <div 
                                className="absolute bottom-0 left-0 right-0 h-3 cursor-ns-resize hover:bg-blue-300/30 transition-colors flex items-center justify-center"
                                onMouseDown={(e) => handleEventMouseDown(e, slot, 'resize')}
                              >
                                <div className="w-4 h-1 rounded-full bg-blue-400/50" />
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {showCurrentTime && (
                        <div 
                          className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                          style={{ top: `${(currentMins - START_HOUR * 60) * PIXELS_PER_MINUTE}px` }}
                        >
                          <div className="w-2.5 h-2.5 rounded-full bg-red-500 absolute -left-1.5" />
                          <div className="h-[2px] bg-red-500 w-full opacity-70" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}