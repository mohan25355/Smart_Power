import { AuthForm } from '@/components/auth/AuthForm';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { Zap } from 'lucide-react';

export default function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse">
          <Zap className="h-12 w-12 text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Left side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-hero relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-glow opacity-50" />
        
        {/* Decorative elements */}
        <div className="absolute top-20 left-20 w-64 h-64 bg-accent/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        
        <div className="relative z-10 flex flex-col justify-center p-12 lg:p-20 text-white">
          <div className="space-y-6">
          
            
            <h1 className="text-4xl lg:text-5xl font-bold leading-tight">
              Predict Your
              <br />
              <span className="text-accent">Electricity Bills</span>
              <br />
              Before They Arrive
            </h1>
            
            <p className="text-lg text-white/70 max-w-md">
              AI-powered consumption forecasting with real TANGEDCO tariff calculations. 
              Save money with smart recommendations.
            </p>
            
            <div className="flex items-center gap-6 pt-4">
              <div className="space-y-1">
                <p className="text-3xl font-bold text-accent">10 Days</p>
                <p className="text-sm text-white/60">Advance Forecast</p>
              </div>
              <div className="w-px h-12 bg-white/20" />
              <div className="space-y-1">
                <p className="text-3xl font-bold text-white">₹ Accurate</p>
                <p className="text-sm text-white/60">Cost Predictions</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - Auth form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 bg-background">
        <AuthForm />
      </div>
    </div>
  );
}
