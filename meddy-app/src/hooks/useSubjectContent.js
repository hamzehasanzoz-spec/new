// useSubjectContent — يحمّل محتوى مادة عند فتحها ويعيد حالة جاهزة للتحديث.
import { useEffect, useState } from 'react';
import {
  getContentVersion, getSubjectQuestions, loadSubject, subscribeContent,
} from '../content/library';

/**
 * @param {string|undefined} subjectId
 * @returns {{version:number, status:'idle'|'loading'|'ready'|'empty'}}
 */
export function useSubjectContent(subjectId) {
  const [state, setState] = useState(() => ({
    version: getContentVersion(),
    status: subjectId && getSubjectQuestions(subjectId) ? 'ready' : 'idle',
  }));

  useEffect(() => {
    let alive = true;
    if (!subjectId) {
      setState({ version: getContentVersion(), status: 'idle' });
      return () => { alive = false; };
    }

    const sync = () => {
      if (!alive) return;
      const questions = getSubjectQuestions(subjectId);
      setState((prev) => ({
        version: getContentVersion(),
        status: questions ? 'ready' : (prev.status === 'loading' ? 'loading' : 'idle'),
      }));
    };
    const unsubscribe = subscribeContent(sync);

    const known = getSubjectQuestions(subjectId);
    if (known) {
      setState({ version: getContentVersion(), status: 'ready' });
    } else {
      setState({ version: getContentVersion(), status: 'loading' });
      loadSubject(subjectId).then((entry) => {
        if (!alive) return;
        setState({
          version: getContentVersion(),
          status: entry?.questions?.length ? 'ready' : 'empty',
        });
      });
    }

    return () => {
      alive = false;
      unsubscribe();
    };
  }, [subjectId]);

  return state;
}
