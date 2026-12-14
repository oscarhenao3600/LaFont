import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api.js';

const SiteContext = createContext(null);

export function SiteProvider({ children }) {
  const [settings, setSettings] = useState({});
  const [sections, setSections] = useState({});
  const [cabins, setCabins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshSiteData = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      setSettings(data.settings || {});
      setSections(data.sections || {});
      setCabins(data.cabins || []);
      setError('');
    } catch (err) {
      setError(err.message || 'No se pudo cargar la información del ecolodge.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSiteData();
  }, [refreshSiteData]);

  return (
    <SiteContext.Provider
      value={{ settings, sections, cabins, loading, error, refreshSiteData }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
