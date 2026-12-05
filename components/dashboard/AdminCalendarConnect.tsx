import React, { useState } from 'react';
import { Calendar, ArrowRight, CheckCircle2, Loader2, LogOut } from 'lucide-react';
import { Language, translations } from '@/lib/translations';
import { GoogleOAuthProvider, useGoogleLogin } from '@react-oauth/google';

// Client ID configured via AI Studio OAuth tool
const clientId = "288594379419-7on3jrdeofcsqg3g419jkujtnummkako.apps.googleusercontent.com";

interface AdminCalendarConnectProps {
  lang: Language;
}

function CalendarConnectContent({ lang }: { lang: Language }) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<any[]>([]);

  const login = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setToken(tokenResponse.access_token);
      fetchEvents(tokenResponse.access_token);
    },
    scope: 'https://www.googleapis.com/auth/calendar',
    onError: error => console.error('Login Failed:', error)
  });

  const fetchEvents = async (accessToken: string) => {
    setLoading(true);
    try {
      const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=' + new Date().toISOString() + '&maxResults=10&orderBy=startTime&singleEvents=true', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      const data = await res.json();
      setEvents(data.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const disconnect = () => {
    setToken(null);
    setEvents([]);
  };

  if (token) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 min-h-[400px]">
        <div className="flex flex-col md:flex-row items-center justify-between mb-8 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-4 mb-4 md:mb-0">
            <div className="h-12 w-12 bg-green-50 text-green-600 rounded-full flex items-center justify-center">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">Connected to Google Calendar</h2>
              <p className="text-slate-500 text-base">Your schedule is synced automatically</p>
            </div>
          </div>
          <button 
            onClick={disconnect}
            className="inline-flex items-center justify-center rounded-lg bg-slate-100 px-4 py-2 text-base font-medium text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Disconnect
          </button>
        </div>

        <div>
          <h3 className="font-semibold text-slate-800 mb-4 flex items-center">
            <Calendar className="h-5 w-5 mr-2 text-blue-600" />
            Upcoming Events
          </h3>
          
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
            </div>
          ) : events.length > 0 ? (
            <div className="space-y-3">
              {events.map((event, i) => (
                <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-100">
                  <div>
                    <h4 className="font-medium text-slate-800">{event.summary || 'Untitled Event'}</h4>
                    <p className="text-base text-slate-500 mt-1">
                      {event.start?.dateTime ? new Date(event.start.dateTime).toLocaleString() : (event.start?.date || 'No date')}
                    </p>
                  </div>
                  {event.htmlLink && (
                    <a 
                      href={event.htmlLink} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="mt-2 sm:mt-0 text-base font-medium text-blue-600 hover:text-blue-700"
                    >
                      View in Calendar &rarr;
                    </a>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-slate-50 rounded-lg border border-slate-100 border-dashed">
              <p className="text-slate-500">No upcoming events found in your primary calendar.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center min-h-[400px] flex flex-col items-center justify-center">
      <div className="h-16 w-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-6">
        <Calendar className="h-8 w-8" />
      </div>
      <h2 className="text-2xl font-bold text-slate-800 mb-4">
        Connect Google Calendar
      </h2>
      <p className="text-slate-600 mb-8 max-w-md mx-auto">
        Sync your class schedule and events directly with Google Calendar. Once connected, your approved class sessions will automatically appear in your calendar.
      </p>
      <button 
        onClick={() => login()}
        className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-3 text-base lg:text-base font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors"
      >
        Connect with Google
        <ArrowRight className="ml-2 h-4 w-4" />
      </button>
    </div>
  );
}

export default function AdminCalendarConnect({ lang }: AdminCalendarConnectProps) {
  return (
    <GoogleOAuthProvider clientId={clientId}>
      <CalendarConnectContent lang={lang} />
    </GoogleOAuthProvider>
  );
}
