import React, { useState, useEffect } from 'react';
import BrandSettingsForm from '../components/BrandSettingsForm';
import { storageService, DEFAULT_BRAND } from '../services/storageService';
import { backendApi } from '../services/backendApi';

export default function BrandSettings({ brand, setBrand, onShowToast }) {
  const [formData, setFormData] = useState({ ...brand });

  useEffect(() => {
    setFormData({ ...brand });
  }, [brand]);

  const persistBrandToBackend = async (nextBrand) => {
    storageService.saveBrandSettings(nextBrand);
    try {
      await backendApi.saveWorkspaceSettingV2('brand', nextBrand);
      return true;
    } catch (err) {
      console.warn('Brand PostgreSQL save fallback:', err);
      return false;
    }
  };

  const handleBrandChange = (updater) => {
    setFormData(prev => {
      const updated = typeof updater === 'function' ? updater(prev) : updater;
      persistBrandToBackend(updated);
      setBrand(updated);
      return updated;
    });
  };

  const handleSave = async () => {
    const dbOk = await persistBrandToBackend(formData);
    setBrand(formData);
    onShowToast?.({
      type: 'success',
      message: dbOk
        ? 'Brand identity saved to PostgreSQL!'
        : 'Brand identity saved locally (offline fallback).'
    });
  };

  const handleReset = async () => {
    if (window.confirm('Reset all brand settings to default?')) {
      await persistBrandToBackend(DEFAULT_BRAND);
      setFormData(DEFAULT_BRAND);
      setBrand(DEFAULT_BRAND);
      onShowToast?.({ type: 'info', message: 'Brand presets reset to default.' });
    }
  };

  return (
    <div className="pb-12">
      <BrandSettingsForm
        brand={formData}
        setBrand={handleBrandChange}
        onSave={handleSave}
        onReset={handleReset}
        onShowToast={onShowToast}
      />
    </div>
  );
}
