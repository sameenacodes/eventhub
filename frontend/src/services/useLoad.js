import { useCallback, useEffect, useState } from 'react';

// Loads data and ignores responses that arrive after the inputs have changed.
export default function useLoad(load, deps) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    load()
      .then((data) => current && setState({ loading: false, data, error: null }))
      .catch((error) => current && setState({ loading: false, data: null, error: error.message }));
    return () => { current = false; };
  }, [...deps, version]); // eslint-disable-line react-hooks/exhaustive-deps

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}
