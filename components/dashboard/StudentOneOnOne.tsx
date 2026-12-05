import { getUserProfile } from '@/app/actions/user';
import React, { useState, useEffect } from 'react';
import { CalendarDays, Clock, CheckCircle2, ArrowRight, Loader2, Info, MessageSquare, Trash2, CreditCard } from 'lucide-react';
import { Language } from '@/lib/translations';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import { cancelStudentClassAction, getOneOnOneSettings } from '@/app/actions/admin';
import { bookOneOnOneClass } from '@/app/actions/booking';
import { format, addDays, startOfToday, parse, isAfter } from 'date-fns';
import { fr, enUS } from 'date-fns/locale';

interface StudentOneOnOneProps {
  lang: Language;
}

type Availability = {
  day_of_week: string;
  start_time: string;
  end_time: string;
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const formatFullDate = (dateStr: string, currentLang: Language) => {
  if (!dateStr) return '';
  const d = parse(dateStr, 'yyyy-MM-dd', new Date());
  if (currentLang === 'fr') {
    const formatted = format(d, 'EEEE d MMMM yyyy', { locale: fr });
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }
  return format(d, 'EEEE, MMMM d, yyyy', { locale: enUS });
};

const formatTimeDisplay = (timeStr: string, currentLang: Language) => {
  if (!timeStr) return '';
  try {
    const parsed = parse(timeStr, 'hh:mm a', new Date());
    if (currentLang === 'fr') {
      return format(parsed, 'HH:mm');
    }
    return timeStr;
  } catch {
    return timeStr;
  }
};

export default function StudentOneOnOne({ lang }: StudentOneOnOneProps) {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [bookingComplete, setBookingComplete] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [notes, setNotes] = useState('');
  
  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [bookedClasses, setBookedClasses] = useState<any[]>([]);
  const [myBookedClasses, setMyBookedClasses] = useState<any[]>([]);
  const [cancelLoading, setCancelLoading] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionDuration, setSessionDuration] = useState(45);
  const [sessionPrice, setSessionPrice] = useState(25);
  const [sessionCurrency, setSessionCurrency] = useState('€');

  // Fetch teacher availability on mount
  const fetchData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const [availRes, classesRes, settingsRes] = await Promise.all([
        supabase.from('teacher_availability').select('*'),
        supabase.from('classes').select('*').gte('schedule_time', new Date().toISOString()),
        getOneOnOneSettings()
      ]);
      
      if (availRes.error) throw availRes.error;
      if (classesRes.error) throw classesRes.error;
      
      if (settingsRes.success) {
        setSessionDuration(settingsRes.duration);
        setSessionPrice(settingsRes.price);
        if (settingsRes.currency) {
          setSessionCurrency(settingsRes.currency);
        }
      }
      
      if (availRes.data) {
        setAvailabilities(availRes.data);
      }
      if (classesRes.data) {
        setBookedClasses(classesRes.data);
        
        if (session) {
          const userId = session.user.id;
          const myClasses = classesRes.data.filter(cls => {
            if (!cls.course_id && cls.zoom_link && cls.zoom_link.startsWith('{')) {
              try {
                const parsed = JSON.parse(cls.zoom_link);
                return parsed.type === '1on1' && parsed.student_id === userId;
              } catch(e) { return false; }
            }
            return false;
          });
          myClasses.sort((a, b) => new Date(a.schedule_time).getTime() - new Date(b.schedule_time).getTime());
          setMyBookedClasses(myClasses);
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [bookingComplete]);

  const handleCancelBooking = async (id: string) => {
    const confirmMsg = lang === 'fr' 
      ? 'Êtes-vous sûr de vouloir annuler cette réservation ?' 
      : 'Are you sure you want to cancel this booking?';
    if (confirm(confirmMsg)) {
      try {
        setCancelLoading(id);
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const result = await cancelStudentClassAction(session.access_token, id);
        if (!result.success) throw new Error(result.error);
        await fetchData();
      } catch (err) {
        console.error('Error canceling booking:', err);
        alert(lang === 'fr' ? "Échec de l'annulation de la réservation." : 'Failed to cancel booking.');
      } finally {
        setCancelLoading(null);
      }
    }
  };

  // 1. Generate available dates for the next 30 days based on teacher's weekly availability
  const today = startOfToday();
  const availableDates = [];
  
  if (!loading && availabilities.length > 0) {
    // Collect days of week that have at least one availability slot
    const availableDaysOfWeek = Array.from(new Set(availabilities.map(a => a.day_of_week)));
    const currentLocale = lang === 'fr' ? fr : enUS;
    
    for (let i = 1; i <= 30; i++) { // look ahead 30 days
      const d = addDays(today, i);
      const dayName = DAY_NAMES[d.getDay()];
      
      if (availableDaysOfWeek.includes(dayName)) {
        const rawDayName = format(d, 'EEE', { locale: currentLocale }).replace('.', '');
        const rawMonth = format(d, 'MMM', { locale: currentLocale }).replace('.', '');
        availableDates.push({
          date: format(d, 'yyyy-MM-dd'),
          dayName: rawDayName.toUpperCase(),
          dayNumber: format(d, 'd'),
          month: rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1),
          fullDayName: dayName
        });
      }
      
      // Keep it to a manageable number of dates in the UI (e.g. 10 dates max)
      if (availableDates.length >= 10) break;
    }
  }

  // 2. Generate time slots for the selected date
  let timeSlots: string[] = [];
  if (selectedDate) {
    const selectedDayObj = availableDates.find(d => d.date === selectedDate);
    if (selectedDayObj) {
      const dayAvailabilities = availabilities.filter(a => a.day_of_week === selectedDayObj.fullDayName);
      
      dayAvailabilities.forEach(avail => {
        const startTime = parse(avail.start_time, 'HH:mm', new Date());
        const endTime = parse(avail.end_time, 'HH:mm', new Date());
        
        let currentSlot = startTime;
        // Generate slots based on duration (duration + 15 min break)
        while (currentSlot < endTime) {
          // ensure the slot + duration doesn't exceed end time
          const slotEnd = new Date(currentSlot.getTime());
          slotEnd.setMinutes(slotEnd.getMinutes() + sessionDuration);
          
          if (isAfter(slotEnd, endTime)) {
            break;
          }
          
          const slotTimeStr = format(currentSlot, 'hh:mm a');
          const formattedTime = format(currentSlot, 'HH:mm:ss');
          const scheduleTimeStr = selectedDate + 'T' + formattedTime;
          
          // Check if this slot overlaps with any booked class
          const slotStart = new Date(scheduleTimeStr).getTime();
          const slotEndMs = slotStart + sessionDuration * 60000;
          
          const isOverlapping = bookedClasses.some(booked => {
            const bookedStart = new Date(booked.schedule_time).getTime();
            const bookedEnd = bookedStart + sessionDuration * 60000; 
            
            // Overlap condition: slotStart < bookedEnd AND slotEndMs > bookedStart
            return slotStart < bookedEnd && slotEndMs > bookedStart;
          });

          if (!isOverlapping) {
            timeSlots.push(slotTimeStr);
          }
          
          // Increment by duration + 15 mins for the next slot
          currentSlot.setMinutes(currentSlot.getMinutes() + sessionDuration + 15);
        }
      });
      
      // Sort slots chronologically
      timeSlots.sort((a, b) => {
        const timeA = parse(a, 'hh:mm a', new Date());
        const timeB = parse(b, 'hh:mm a', new Date());
        return timeA.getTime() - timeB.getTime();
      });
    }
  }

  const handleBook = async () => {
    if (selectedDate && selectedTime) {
      setBookingLoading(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error("No active session");
        
        const userData = await getUserProfile(session.access_token);
        const studentName = userData ? userData.first_name + ' ' + userData.last_name : 'Unknown Student';
        
        // Safer cross-browser parsing
        const parsedTime = parse(selectedTime, 'hh:mm a', new Date());
        const dateObj = parse(selectedDate, 'yyyy-MM-dd', new Date());
        dateObj.setHours(parsedTime.getHours());
        dateObj.setMinutes(parsedTime.getMinutes());
        dateObj.setSeconds(0);
        dateObj.setMilliseconds(0);
        
        const zoom_link = JSON.stringify({
          type: '1on1',
          student_id: session.user.id,
          student_name: studentName,
          notes: notes,
          level: 'Custom'
        });
        
        const result = await bookOneOnOneClass({
          schedule_time: dateObj.toISOString(),
          zoom_link,
          student_id: session.user.id
        });
        
        if (!result.success) {
          throw new Error(result.error);
        }
        setBookingComplete(true);
      } catch (err) {
        console.error("Booking error:", err);
        alert(lang === 'fr' ? "Échec de la réservation. Veuillez réessayer." : "Failed to book session. Please try again.");
      } finally {
        setBookingLoading(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (bookingComplete) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center min-h-[400px] flex flex-col items-center justify-center">
        <div className="h-20 w-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-4">
          {lang === 'fr' ? 'Session réservée !' : 'Session Booked!'}
        </h2>
        <p className="text-slate-600 mb-8 max-w-md mx-auto">
          {lang === 'fr' ? (
            <>
              Votre session avec Frau Asma est confirmée pour le{' '}
              <strong className="text-slate-800">
                {formatFullDate(selectedDate, lang)} à {formatTimeDisplay(selectedTime, lang)}
              </strong>.
            </>
          ) : (
            <>
              Your session with Frau Asma is confirmed for{' '}
              <strong className="text-slate-800">
                {format(parse(selectedDate, 'yyyy-MM-dd', new Date()), 'MMMM d, yyyy')} at {selectedTime}
              </strong>.
            </>
          )}
        </p>
        <button 
          onClick={() => {
            setBookingComplete(false);
            setSelectedDate('');
            setSelectedTime('');
            setNotes('');
          }}
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors"
        >
          {lang === 'fr' ? 'Réserver une autre session' : 'Book Another Session'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-blue-600" />
            {lang === 'fr' ? 'Réserver une session 1-à-1' : 'Book 1 on 1 Session'}
          </h2>
          <p className="text-slate-600 mt-1">{lang === 'fr' ? 'Planifiez une session de tutorat privé avec Frau Asma.' : 'Schedule a private tutoring session with Frau Asma.'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Date Selection */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-blue-600" />
              {lang === 'fr' ? '1. Sélectionner une date' : '1. Select a Date'}
            </h3>
            
            {availableDates.length > 0 ? (
              <div className="flex overflow-x-auto pb-4 gap-3 snap-x scrollbar-hide">
                {availableDates.map((d) => (
                  <button
                    key={d.date}
                    onClick={() => {
                      setSelectedDate(d.date);
                      setSelectedTime(''); // reset time when date changes
                    }}
                    className={`shrink-0 snap-start w-24 h-28 rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                      selectedDate === d.date 
                        ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-sm' 
                        : 'border-slate-200 bg-white hover:border-blue-300 text-slate-600'
                    }`}
                  >
                    <span className="text-sm font-semibold uppercase tracking-wider mb-1 opacity-80">{d.dayName}</span>
                    <span className="text-2xl font-bold">{d.dayNumber}</span>
                    <span className="text-base font-medium mt-1">{d.month}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-slate-50 rounded-lg flex items-center gap-3 text-slate-600">
                <Info className="w-5 h-5 text-slate-400" />
                <p>
                  {lang === 'fr' 
                    ? "Aucune disponibilité n'est actuellement programmée par l'enseignante. Veuillez vérifier ultérieurement." 
                    : "No availability is currently scheduled by the teacher. Please check back later."}
                </p>
              </div>
            )}
          </div>

          {/* Time Selection */}
          <div className={`bg-white rounded-xl shadow-sm border border-slate-200 p-6 transition-opacity duration-300 ${!selectedDate ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-600" />
              {lang === 'fr' ? '2. Sélectionner une heure' : '2. Select a Time'}
            </h3>
            
            {selectedDate && timeSlots.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {timeSlots.map((time) => (
                  <button
                    key={time}
                    onClick={() => setSelectedTime(time)}
                    className={`py-3 rounded-lg border-2 text-base font-semibold transition-all ${
                      selectedTime === time
                        ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-slate-50'
                    }`}
                  >
                    {formatTimeDisplay(time, lang)}
                  </button>
                ))}
              </div>
            ) : selectedDate && timeSlots.length === 0 ? (
              <p className="text-slate-500 py-4">
                {lang === 'fr' ? 'Aucun créneau horaire disponible pour cette date.' : 'No available times for this date.'}
              </p>
            ) : (
              <p className="text-slate-500 py-4">
                {lang === 'fr' ? "Veuillez d'abord sélectionner une date pour voir les créneaux disponibles." : "Please select a date first to view available times."}
              </p>
            )}
          </div>

          {/* Step 3: Additional Notes */}
          <div className={`bg-white rounded-xl shadow-sm border border-slate-200 p-6 transition-opacity duration-300 ${!selectedTime ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-600" />
              {lang === 'fr' ? '3. Remarques supplémentaires (Optionnel)' : '3. Additional Notes (Optional)'}
            </h3>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                lang === 'fr'
                  ? "Sur quoi souhaitez-vous vous concentrer durant cette séance ? (ex. : Grammaire, Expression orale, Préparation à l'examen Goethe...)"
                  : "What would you like to focus on during this session? (e.g., Grammar, Speaking practice, Goethe Exam prep...)"
              }
              className="w-full rounded-lg border-slate-200 focus:border-blue-500 focus:ring-blue-500 text-base p-3 resize-none"
              rows={3}
            />
          </div>

          {/* My Booked Classes */}
          {myBookedClasses.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mt-6">
              <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-purple-600" />
                {lang === 'fr' ? 'Mes cours à venir' : 'My Upcoming Classes'}
              </h3>
              <div className="space-y-3">
                {myBookedClasses.map((cls, idx) => {
                  const classTime = new Date(cls.schedule_time).getTime();
                  const isCancelable = (classTime - Date.now()) / (1000 * 60 * 60) > 24;
                  return (
                  <div key={idx} className="flex items-center justify-between p-4 border border-slate-200 rounded-lg bg-slate-50">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center font-bold">
                        1:1
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800">
                          {lang === 'fr'
                            ? format(new Date(cls.schedule_time), 'EEEE d MMMM yyyy', { locale: fr })
                            : format(new Date(cls.schedule_time), 'EEEE, MMMM d, yyyy', { locale: enUS })}
                        </p>
                        <p className="text-sm text-slate-500">
                          {lang === 'fr'
                            ? format(new Date(cls.schedule_time), 'HH:mm')
                            : format(new Date(cls.schedule_time), 'hh:mm a')}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleCancelBooking(cls.id)}
                      disabled={cancelLoading === cls.id || !isCancelable}
                      className={`p-2 rounded-lg transition-colors border border-transparent ${
                        isCancelable 
                          ? 'text-slate-400 hover:text-red-600 hover:bg-red-50 hover:border-red-200' 
                          : 'text-slate-300 cursor-not-allowed opacity-50'
                      }`}
                      title={
                        isCancelable 
                          ? (lang === 'fr' ? 'Annuler la réservation' : 'Cancel Booking') 
                          : (lang === 'fr' ? "Impossible d'annuler moins de 24 heures avant le cours" : 'Cannot cancel within 24 hours of class')
                      }
                    >
                      {cancelLoading === cls.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </div>
                )})}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 sticky top-24">
            <h3 className="font-semibold text-slate-800 mb-6">
              {lang === 'fr' ? 'Récapitulatif de la session' : 'Session Summary'}
            </h3>
            
            <div className="flex items-center gap-4 mb-6">
              <div className="h-16 w-16 rounded-full bg-slate-200 border-2 border-white overflow-hidden relative shrink-0">
                <Image src="/Logo.png" alt="Teacher" fill className="object-contain p-1" referrerPolicy="no-referrer" />
              </div>
              <div>
                <h4 className="font-bold text-slate-800">Frau Asma</h4>
                <p className="text-base text-slate-500">
                  {lang === 'fr' ? "Professeure d'allemand" : 'German Teacher'}
                </p>
              </div>
            </div>
            
            <div className="space-y-4 mb-8">
              <div className="flex items-start gap-3">
                <CalendarDays className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-base font-medium text-slate-500">Date</p>
                  <p className="font-medium text-slate-800">
                    {selectedDate ? formatFullDate(selectedDate, lang) : (lang === 'fr' ? 'Non sélectionnée' : 'Not selected')}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-base font-medium text-slate-500">{lang === 'fr' ? 'Heure' : 'Time'}</p>
                  <p className="font-medium text-slate-800">
                    {selectedTime ? `${formatTimeDisplay(selectedTime, lang)} (${sessionDuration} min)` : (lang === 'fr' ? 'Non sélectionnée' : 'Not selected')}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CreditCard className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-base font-medium text-slate-500">{lang === 'fr' ? 'Prix' : 'Price'}</p>
                  <p className="font-medium text-slate-800">
                    {sessionCurrency === '€' || sessionCurrency === '$' || sessionCurrency === '£' 
                      ? `${sessionCurrency}${sessionPrice}` 
                      : `${sessionPrice} ${sessionCurrency}`}
                  </p>
                </div>
              </div>
            </div>
            
            <button 
              onClick={handleBook}
              disabled={!selectedDate || !selectedTime || bookingLoading}
              className="w-full inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-3.5 text-base font-semibold text-white shadow-md hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              {bookingLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  {lang === 'fr' ? 'Confirmer la réservation' : 'Confirm Booking'}
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
            <p className="text-base text-center text-slate-500 mt-4">
              {lang === 'fr' ? "Annulation gratuite jusqu'à 24h à l'avance." : "Free cancellation up to 24h in advance."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
