'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { createSession } from '@/lib/api/sessions';
import { Shield } from 'lucide-react';

export default function ChatIndexPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [status, setStatus] = useState('Connecting...');
  const creating = useRef(false);

  useEffect(() => {
    if (creating.current) return;
    creating.current = true;

    const init = async () => {
      const supabase = createClient();

      // Wait for auth state to be ready — this is the reliable way
      // onAuthStateChange fires as soon as the session is available
      const getTokenReliably = (): Promise<string | null> => {
        return new Promise((resolve) => {
          // Set a timeout in case auth never fires
          const timeout = setTimeout(() => resolve(null), 8000);

          // Check if session already exists immediately
          supabase.auth.getSession().then(({ data: { session } }) => {
            if (session?.access_token) {
              clearTimeout(timeout);
              resolve(session.access_token);
            } else {
              // Wait for auth state change (fires after OAuth redirect)
              const { data: { subscription } } = supabase.auth.onAuthStateChange(
                (_event, session) => {
                  if (session?.access_token) {
                    clearTimeout(timeout);
                    subscription.unsubscribe();
                    resolve(session.access_token);
                  }
                }
              );
            }
          }).catch(() => {
            clearTimeout(timeout);
            resolve(null);
          });
        });
      };

      try {
        setStatus('Authenticating...');
        const token = await getTokenReliably();

        if (!token) {
          router.replace('/login');
          return;
        }

        setStatus('Setting up your conversation...');
        const session = await createSession(token);

        if (session?.id) {
          router.replace(`/chat/${session.id}`);
        } else {
          setError('Failed to create session. Please try again.');
          creating.current = false;
        }

      } catch (err: any) {
        const msg = err?.message || String(err);

        if (
          msg.includes('fetch') ||
          msg.includes('connect') ||
          msg.includes('Failed to fetch') ||
          msg.includes('network') ||
          msg.includes('ECONNREFUSED')
        ) {
          setError('Cannot reach the backend at http://localhost:8000.\n\nMake sure uvicorn is running in your backend terminal:\n\ncd backend\nvenv\\Scripts\\activate\nuvicorn app.main:app --reload');
        } else if (msg.includes('401')) {
          setError('Authentication failed (401).\n\nCheck your backend/.env:\n- SUPABASE_URL\n- SUPABASE_SERVICE_ROLE_KEY');
        } else {
          setError(msg);
        }

        creating.current = false;
      }
    };

    init();
  }, []);

  if (error) return (
    <div className="flex items-center justify-center h-full px-6">
      <div
        className="max-w-md w-full p-6 rounded-2xl animate-fade-in"
        style={{ border: '1px solid rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.05)' }}
      >
        <div className="text-3xl text-center mb-3">⚠️</div>
        <h2
          className="font-semibold text-center mb-3"
          style={{ color: 'var(--text)' }}
        >
          Connection Error
        </h2>
        <p
          className="text-sm mb-4 whitespace-pre-line"
          style={{ color: '#f87171' }}
        >
          {error}
        </p>
        <button
          onClick={() => {
            creating.current = false;
            setError('');
            window.location.reload();
          }}
          className="w-full py-2 rounded-xl text-sm font-medium text-white transition-all hover:opacity-90"
          style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}
        >
          Try again
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex items-center justify-center h-full">
      <div className="flex flex-col items-center gap-4">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #4f46e5, #6366f1)' }}
        >
          <Shield className="w-7 h-7 text-white" />
        </div>
        <div className="flex gap-1.5">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </div>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {status}
        </p>
      </div>
    </div>
  );
}