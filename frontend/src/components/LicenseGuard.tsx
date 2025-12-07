import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Navigate } from 'react-router-dom';
import api from '@/lib/api';
import { Shield, Loader2 } from 'lucide-react';

interface LicenseGuardProps {
  children: React.ReactNode;
}

export const LicenseGuard = ({ children }: LicenseGuardProps) => {
  const [shouldCheck, setShouldCheck] = useState(true);

  // Check license status
  const { data: statusData, isLoading, refetch } = useQuery({
    queryKey: ['license-status-guard'],
    queryFn: async () => {
      const response = await api.get('/license/status');
      return response.data.data;
    },
    enabled: shouldCheck,
    refetchInterval: 60000, // Check every minute
    retry: 3,
  });

  const status = statusData?.status;

  // Periodic background check (every 5 minutes)
  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [refetch]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <div className="bg-white p-8 rounded-lg shadow-lg">
            <Loader2 className="w-12 h-12 text-primary-600 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">جاري التحقق من الترخيص...</p>
          </div>
        </div>
      </div>
    );
  }

  // If license is invalid, redirect to activation
  if (status && !status.isValid) {
    return <Navigate to="/activation" replace />;
  }

  // License is valid, allow access
  return <>{children}</>;
};

export default LicenseGuard;

