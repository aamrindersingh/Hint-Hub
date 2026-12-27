import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { auth } from '@/lib/firebase';
import { UserCheck } from 'lucide-react';

const LiveUserCount = () => {
  const [totalUserCount, setTotalUserCount] = useState(0);
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    let timers: ReturnType<typeof setInterval>[] = [];

    const stopTimers = () => {
      timers.forEach(clearInterval);
      timers = [];
    };

    const updateUserActivity = async () => {
      if (!auth.currentUser) return;

      try {
        // Track user visit in total_users table
        const { error: trackError } = await supabase.rpc('track_user_visit', {
          user_uid: auth.currentUser.uid
        });

        if (trackError) {
          console.error('Error tracking user visit:', trackError);
        }
      } catch (error) {
        console.error('Error in updateUserActivity:', error);
      }
    };

    const fetchTotalUsers = async () => {
      try {
        const { data, error } = await supabase.rpc('get_total_user_count');

        if (error) {
          console.error('Error fetching total users:', error);
          return;
        }

        setTotalUserCount(data || 0);
      } catch (error) {
        console.error('Error in fetchTotalUsers:', error);
      }
    };

    const unsubscribe = auth.onAuthStateChanged((user) => {
      stopTimers();
      setIsOnline(!!user);
      if (!user) return;

      updateUserActivity();
      fetchTotalUsers();
      timers = [
        setInterval(updateUserActivity, 30000),
        setInterval(fetchTotalUsers, 60000),
      ];
    });

    return () => {
      stopTimers();
      unsubscribe();
    };
  }, []);

  // Don't show if user is not authenticated
  if (!isOnline) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      {/* Total Users Only */}
      <div className="flex items-center gap-1">
        <UserCheck className="h-4 w-4" />
        <span className="hidden sm:inline">
          {totalUserCount.toLocaleString()} total users
        </span>
        <span className="sm:hidden">
          {totalUserCount.toLocaleString()}
        </span>
      </div>
    </div>
  );
};

export default LiveUserCount;