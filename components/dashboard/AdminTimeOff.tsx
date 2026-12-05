import React, { useState } from 'react';
import { Coffee, Plus, Calendar, Clock, Trash2 } from 'lucide-react';
import { Language } from '@/lib/translations';

interface AdminTimeOffProps {
  lang: Language;
}

export default function AdminTimeOff({ lang }: AdminTimeOffProps) {
  const [timeOffs, setTimeOffs] = useState<any[]>([
    { id: 1, startDate: '2026-08-15', endDate: '2026-08-20', reason: 'Summer Vacation' },
    { id: 2, startDate: '2026-09-01', endDate: '2026-09-02', reason: 'Conference' }
  ]);
  const [showForm, setShowForm] = useState(false);
  
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) return;
    
    const newTimeOff = {
      id: Date.now(),
      startDate,
      endDate,
      reason
    };
    
    setTimeOffs([newTimeOff, ...timeOffs]);
    setStartDate('');
    setEndDate('');
    setReason('');
    setShowForm(false);
  };

  const handleDelete = (id: number) => {
    setTimeOffs(timeOffs.filter(t => t.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Coffee className="h-6 w-6 text-blue-600" />
            {lang === 'fr' ? 'Gérer les Congés' : 'Manage Time Off'}
          </h2>
          <p className="text-slate-600 mt-1">{lang === 'fr' ? 'Planifiez vos vacances et jours d\'indisponibilité.' : 'Schedule your vacations and unavailable days.'}</p>
        </div>
        {!showForm && (
          <button 
            onClick={() => setShowForm(true)}
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-blue-500 transition-colors"
          >
            <Plus className="h-4 w-4 mr-2" />
            {lang === 'fr' ? 'Ajouter un Congé' : 'Add Time Off'}
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">{lang === 'fr' ? 'Nouvelle demande de congé' : 'New Time Off Request'}</h3>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-base font-medium text-slate-700 block">{lang === 'fr' ? 'Date de début' : 'Start Date'}</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="block w-full pl-10 rounded-lg border-slate-200 focus:border-blue-500 focus:ring-blue-500 text-base"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-base font-medium text-slate-700 block">End Date</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="block w-full pl-10 rounded-lg border-slate-200 focus:border-blue-500 focus:ring-blue-500 text-base"
                  />
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-base font-medium text-slate-700 block">Reason / Note (Optional)</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Summer Vacation, Conference"
                className="block w-full rounded-lg border-slate-200 focus:border-blue-500 focus:ring-blue-500 text-base"
              />
            </div>
            
            <div className="flex gap-3 justify-end pt-2">
              <button 
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-base font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="px-4 py-2 text-base font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors"
              >
                Save Time Off
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h3 className="font-semibold text-slate-800">{lang === 'fr' ? 'Congés programmés' : 'Scheduled Time Offs'}</h3>
        </div>
        {timeOffs.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {timeOffs.map((t) => (
              <div key={t.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="h-10 w-10 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center shrink-0 mt-1">
                    <Coffee className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-800">{t.reason || 'Unavailable'}</h4>
                    <div className="flex items-center gap-3 mt-1 text-base text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(t.startDate).toLocaleDateString()}
                      </span>
                      <span>&rarr;</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(t.endDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => handleDelete(t.id)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors self-start sm:self-center shrink-0"
                  title="Delete"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500">
            No time offs scheduled.
          </div>
        )}
      </div>
    </div>
  );
}
