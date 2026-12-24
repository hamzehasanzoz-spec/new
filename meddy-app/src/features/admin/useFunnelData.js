// useFunnelData.js — جلب صفوف analytics_events الإدارية للفترة المحددة.
// القراءة محمية بسياسة RLS للمدير فقط (supabase-funnel.sql)؛ لا تُقرأ أي بيانات شخصية.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { friendlyAction } from '../../lib/friendlyError';

export const FUNNEL_PAGE_SIZE = 1000;
export const FUNNEL_MAX_ROWS = 5000;

/**
 * يجلب أحدث صفوف القياس ضمن آخر `days` يوماً على صفحات (حد Supabase الافتراضي 1000 صف)،
 * ويعيد حالة التحميل والخطأ وإعادة المحاولة.
 */
export default function useFunnelData(days = 30) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [truncated, setTruncated] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const reload = useCallback(() => setRefreshKey((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const since = new Date(Date.now() - days * 86400000).toISOString();
        const collected = [];
        let capped = false;
        for (let from = 0; from < FUNNEL_MAX_ROWS; from += FUNNEL_PAGE_SIZE) {
          const to = Math.min(from + FUNNEL_PAGE_SIZE, FUNNEL_MAX_ROWS) - 1;
          const { data, error: queryError } = await supabase
            .from('analytics_events')
            .select('id, session_id, events, created_at')
            .gte('created_at', since)
            .order('created_at', { ascending: false })
            .range(from, to);
          if (queryError) throw queryError;
          const page = Array.isArray(data) ? data : [];
          collected.push(...page);
          if (page.length < (to - from + 1)) break;
          if (to + 1 >= FUNNEL_MAX_ROWS) capped = true;
        }
        if (!cancelled) {
          setRows(collected);
          setTruncated(capped);
        }
      } catch (err) {
        if (!cancelled) {
          setRows([]);
          setTruncated(false);
          setError(friendlyAction('تحميل قمع المنتج', err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setLoaded(true);
        }
      }
    };
    load();
    return () => { cancelled = true; };
  }, [days, refreshKey]);

  return { rows, loading, loaded, error, truncated, reload };
}
