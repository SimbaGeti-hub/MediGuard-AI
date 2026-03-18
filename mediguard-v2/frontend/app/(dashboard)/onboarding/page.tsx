'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getToken } from '@/lib/supabase/client';
import { updateProfile } from '@/lib/api/profile';
import { Shield, ArrowRight, Loader2 } from 'lucide-react';

const steps = [
  { title: "Welcome to MediGuard AI", subtitle: "Your personal health companion", emoji: "🏥", fields: [] },
  { title: "Tell us about you", subtitle: "This helps us give personalized advice", emoji: "👤", fields: [
    {label:"Full Name", key:"full_name", type:"text"}, {label:"Age", key:"age", type:"number"},
    {label:"Gender", key:"gender", type:"text"}, {label:"Blood Type", key:"blood_type", type:"text"},
  ]},
  { title: "Medical History", subtitle: "Optional but very helpful", emoji: "📋", fields: [
    {label:"Known Conditions", key:"medical_conditions", type:"textarea"},
    {label:"Current Medications", key:"medications", type:"textarea"},
    {label:"Allergies", key:"allergies", type:"textarea"},
  ]},
  { title: "Emergency Contact", subtitle: "Who should we notify in an emergency?", emoji: "🚨", fields: [
    {label:"Contact Name", key:"emergency_contact_name", type:"text"},
    {label:"Phone Number", key:"emergency_contact_phone", type:"tel"},
  ]},
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const current = steps[step];
  const isLast = step === steps.length - 1;

  const handleNext = async () => {
    if (isLast) {
      setSaving(true);
      const token = await getToken();
      if (token && Object.keys(data).length > 0) await updateProfile(data, token).catch(console.error);
      router.push('/chat');
      return;
    }
    setStep(s => s + 1);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #0d0d14, #13131f)' }}>
      <div className="w-full max-w-md animate-fade-in">
        {/* Progress */}
        <div className="flex gap-1.5 mb-8">
          {steps.map((_, i) => <div key={i} className={`flex-1 h-1 rounded-full transition-all ${i <= step ? 'bg-indigo-500' : 'bg-white/10'}`} />)}
        </div>
        <div className="rounded-2xl p-8 glass">
          <div className="text-center mb-6">
            <div className="text-5xl mb-4">{current.emoji}</div>
            <h2 className="text-xl font-bold text-white">{current.title}</h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>{current.subtitle}</p>
          </div>
          {current.fields.length > 0 && (
            <div className="space-y-3 mb-6">
              {current.fields.map(f => (
                <div key={f.key}>
                  <label className="block text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>{f.label}</label>
                  {f.type === 'textarea'
                    ? <textarea rows={2} value={data[f.key] || ''} onChange={e => setData((d: any) => ({...d, [f.key]: e.target.value}))}
                        className="w-full px-3 py-2 rounded-xl text-sm bg-white/5 border border-white/10 text-white focus:outline-none focus:border-indigo-500 resize-none transition-all" />
                    : <input type={f.type} value={data[f.key] || ''} onChange={e => setData((d: any) => ({...d, [f.key]: e.target.value}))}
                        className="w-full px-3 py-2 rounded-xl text-sm bg-white/5 border border-white/10 text-white focus:outline-none focus:border-indigo-500 transition-all" />}
                </div>
              ))}
            </div>
          )}
          <button onClick={handleNext} disabled={saving}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium text-white transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}>
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" />Setting up...</>
              : step === 0 ? <>Get Started <ArrowRight className="w-4 h-4" /></>
              : isLast ? 'Finish Setup' : <>Next <ArrowRight className="w-4 h-4" /></>}
          </button>
          {step > 0 && <button onClick={() => setStep(s => s-1)} className="w-full py-2 text-xs mt-2 transition-all hover:text-white" style={{ color: 'var(--text-muted)' }}>Back</button>}
        </div>
      </div>
    </div>
  );
}
