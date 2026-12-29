import React, { useState } from 'react';
import { motion } from 'motion/react';
import { X, Lock, FileText, Check } from 'lucide-react';
import { PayrollSettings, CustomAllowance, ColumnType } from '../types';
import { HARDCODED_GEMINI_KEY, ADMIN_PASSWORD } from '../config';

interface SettingsModalProps {
  settings: PayrollSettings;
  onSave: (newSettings: PayrollSettings) => void;
  onColumnsChange: (columns: CustomAllowance[]) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onSave, onColumnsChange, onClose }: SettingsModalProps) {
  const [localSettings, setLocalSettings] = useState<PayrollSettings>(() => ({
    ...settings,
    customAllowances: (settings.customAllowances || []).map((c, i) => ({
      ...c,
      id: c.id || `col_legacy_${i}`,
      type: c.type || 'percent',
    })),
  }));
  const [showFileUnlock, setShowFileUnlock] = useState(false);
  const [filePassword, setFilePassword] = useState('');
  const [isFileUnlocked, setIsFileUnlocked] = useState(false);
  const [optionDrafts, setOptionDrafts] = useState<Record<string, string>>({});

  // Columns are read from the live settings so they always reflect the latest change
  const columns = settings.customAllowances || [];

  const handleChange = (key: keyof PayrollSettings, value: string) => {
    const num = parseFloat(value);
    setLocalSettings(prev => ({
      ...prev,
      [key]: isNaN(num) ? 0 : num / 100 // Convert percentage to decimal
    }));
  };

  // Saves rates and labels, but keeps the columns already applied live
  const commit = (s: PayrollSettings) => onSave({ ...s, customAllowances: columns });

  const handleSave = () => commit(localSettings);

  // ---- Dynamic column actions: applied immediately ----
  const addCustomColumn = () => {
    onColumnsChange([
      ...columns,
      { id: `col_${Date.now()}`, label: '', type: 'text', rate: 0, options: [] },
    ]);
  };

  const updateCustomColumn = (id: string, changes: Partial<CustomAllowance>) => {
    onColumnsChange(columns.map(c => (c.id === id ? { ...c, ...changes } : c)));
  };

  const removeCustomColumn = (id: string) => {
    onColumnsChange(columns.filter(c => c.id !== id));
  };

  const addOption = (id: string) => {
    const value = (optionDrafts[id] || '').trim();
    if (!value) return;
    onColumnsChange(columns.map(c =>
      c.id === id && !(c.options || []).includes(value)
        ? { ...c, options: [...(c.options || []), value] }
        : c
    ));
    setOptionDrafts(prev => ({ ...prev, [id]: '' }));
  };

  const removeOption = (id: string, value: string) => {
    onColumnsChange(columns.map(c =>
      c.id === id ? { ...c, options: (c.options || []).filter(o => o !== value) } : c
    ));
  };

  const InputField = ({ label, valueKey }: { label: string; valueKey: keyof PayrollSettings }) => {
    const [draftValue, setDraftValue] = useState(Math.round((localSettings[valueKey] as number) * 100).toString());

    const handleBlur = () => {
      const num = parseFloat(draftValue);
      handleChange(valueKey, isNaN(num) ? '0' : num.toString());
    };

    return (
      <div className="flex justify-between items-center bg-white/5 p-2 rounded-lg border border-white/10 group hover:border-[#fc5c65]/50 transition-colors">
        <label className="text-white/80 text-sm group-hover:text-white transition-colors">{label}</label>
        <div className="flex items-center gap-1 shadow-[0_0_10px_rgba(252,92,101,0.2)]">
          <input
            type="number"
            step="1"
            value={draftValue}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setDraftValue(e.target.value)}
            onBlur={handleBlur}
            className="w-16 bg-black/40 border border-white/20 rounded px-2 py-1 text-white text-right focus:outline-none focus:border-[#fc5c65] focus:ring-1 focus:ring-[#fc5c65] transition-all"
          />
          <span className="text-white/50">%</span>
        </div>
      </div>
    );
  };

  const LabelInputField = ({ labelKey }: { labelKey: string }) => {
    const [draftValue, setDraftValue] = useState(localSettings[`${labelKey}Label` as keyof PayrollSettings] as string);

    const handleBlur = () => {
      setLocalSettings(prev => ({ ...prev, [`${labelKey}Label`]: draftValue }));
    };

    return (
      <input
        type="text"
        value={draftValue}
        onChange={(e) => setDraftValue(e.target.value)}
        onBlur={handleBlur}
        className="bg-black/40 border border-white/20 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-[#fc5c65] focus:ring-1 focus:ring-[#fc5c65] shadow-[0_0_5px_rgba(252,92,101,0.2)] transition-all"
        placeholder={labelKey.toUpperCase()}
      />
    );
  };

  if (showFileUnlock) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-blue-500/20 backdrop-blur-md" onClick={() => setShowFileUnlock(false)}></div>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative bg-[#1e1e1e] border-2 border-blue-500/50 rounded-xl w-full max-w-2xl flex flex-col shadow-[0_0_50px_rgba(59,130,246,0.3)] overflow-hidden font-mono"
          onClick={e => e.stopPropagation()}
        >
          {/* File Header */}
          <div className="flex items-center bg-[#2d2d2d] border-b border-white/10 px-4 py-2">
            <div className="flex gap-2 mr-4">
              <div className="w-3 h-3 rounded-full bg-red-500 cursor-pointer" onClick={() => setShowFileUnlock(false)}></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
            </div>
            <div className="text-white/50 text-xs flex items-center gap-2">
              <FileText size={14} /> api_key_secret.txt
            </div>
          </div>

          {!isFileUnlocked ? (
            <div className="p-12 flex flex-col items-center justify-center min-h-[300px]">
              <Lock size={48} className="text-blue-500 mb-6" />
              <h2 className="text-blue-400 font-bold mb-2">Protected File</h2>
              <p className="text-blue-400/50 text-xs mb-6 text-center max-w-sm">
                Enter the password you set in the settings to unlock this file.
              </p>
              <input
                type="password"
                value={filePassword}
                onChange={(e) => setFilePassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (filePassword === (ADMIN_PASSWORD || '')) {
                      setIsFileUnlocked(true);
                      setFilePassword('');
                    } else {
                      alert("Incorrect password!");
                    }
                  }
                }}
                placeholder="Enter Password..."
                className="bg-black/50 border border-white/20 text-white px-4 py-2 rounded-lg focus:outline-none focus:border-blue-500 text-center tracking-widest"
                autoFocus
              />
              <div className="flex gap-4 mt-4">
                <button
                  className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg text-sm transition-colors"
                  onClick={() => setShowFileUnlock(false)}
                >
                  Cancel
                </button>
                <button
                  className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded-lg text-sm transition-colors"
                  onClick={() => {
                    if (filePassword === (ADMIN_PASSWORD || '')) {
                      setIsFileUnlocked(true);
                      setFilePassword('');
                    } else {
                      alert("Incorrect password!");
                    }
                  }}
                >
                  Unlock
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col p-6 min-h-[400px]">
              <textarea
                value={localSettings.geminiApiKey !== undefined ? localSettings.geminiApiKey : (HARDCODED_GEMINI_KEY || '')}
                onChange={(e) => {
                  setLocalSettings(prev => ({ ...prev, geminiApiKey: e.target.value }));
                }}
                placeholder={"Paste your Gemini API Key here...\nExample: AIzaSyD-..."}
                className="flex-1 w-full bg-black/40 text-blue-400 border border-white/10 rounded-lg p-4 focus:outline-none focus:border-blue-500/50 resize-none font-mono text-sm shadow-inner"
              />

              <div className="flex justify-end mt-4 gap-4">
                <button
                  type="button"
                  onClick={async () => {
                    const keyToTest = localSettings.geminiApiKey || HARDCODED_GEMINI_KEY;
                    if (!keyToTest) {
                      alert("Please paste a key first!");
                      return;
                    }
                    try {
                      alert("⏳ Verifying your API Key with Google... Please wait.");
                      const cleanKey = (keyToTest || '').trim();
                      if (!cleanKey) throw new Error("Key is empty. Please paste a valid key.");
                      const { GoogleGenAI } = await import("@google/genai");
                      const ai = new GoogleGenAI({ apiKey: cleanKey });
                      const response = await ai.models.generateContent({ model: "gemini-3-flash-preview", contents: "hi" });
                      if (response.text) {
                        alert("✅ TOTAL VICTORY! Your key is 100% working and cleaned.");
                        setLocalSettings(prev => ({ ...prev, geminiApiKey: cleanKey }));
                      }
                    } catch (e: any) {
                      alert("❌ Key Error: " + (e.message || "Unknown error"));
                    }
                  }}
                  className="bg-[#fd79a8]/20 hover:bg-[#fd79a8]/40 text-[#fd79a8] font-bold px-6 py-2 rounded-lg text-sm transition-colors border border-[#fd79a8]/40"
                >
                  Test Key Connection
                </button>
                <button
                  onClick={() => {
                    setShowFileUnlock(false);
                    const keyToMerge = localSettings.geminiApiKey !== undefined ? localSettings.geminiApiKey : '';
                    commit({ ...localSettings, geminiApiKey: keyToMerge });
                  }}
                  className="bg-green-500 hover:bg-green-600 text-black font-bold px-6 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors"
                >
                  <Check size={16} /> Save & Close File
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-[#05050f]/80 backdrop-blur-sm"></div>
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative bg-[#16213e]/95 backdrop-blur-xl border-2 rounded-3xl p-6 max-w-[600px] w-full"
        style={{ borderColor: "#fc5c65", boxShadow: "0 10px 40px #fc5c6530" }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-center mb-4 text-[#fc5c65]">
          ⚙️ Payroll Settings
        </h2>

        <div className="grid grid-cols-2 gap-x-6 gap-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar p-2">
          <div className="space-y-2">
            <h3 className="text-[#00ffcc] font-semibold mb-2 border-b border-white/10 pb-1">Officer Rates</h3>
            <InputField label="DA Rate" valueKey="daOfficer" />
            <InputField label="HRA Rate" valueKey="hraOfficer" />
            <InputField label="Tax Rate" valueKey="taxOfficer" />
          </div>

          <div className="space-y-2">
            <h3 className="text-[#00ffcc] font-semibold mb-2 border-b border-white/10 pb-1">Manager Rates</h3>
            <InputField label="DA Rate" valueKey="daManager" />
            <InputField label="HRA Rate" valueKey="hraManager" />
            <InputField label="Tax Rate" valueKey="taxManager" />
          </div>

          <div className="space-y-2">
            <h3 className="text-[#00ffcc] font-semibold mb-2 border-b border-white/10 pb-1">Teacher Rates</h3>
            <InputField label="DA Rate" valueKey="daTeacher" />
            <InputField label="HRA Rate" valueKey="hraTeacher" />
            <InputField label="Tax Rate" valueKey="taxTeacher" />
          </div>

          <div className="space-y-2">
            <h3 className="text-[#00ffcc] font-semibold mb-2 border-b border-white/10 pb-1">Default (Others)</h3>
            <InputField label="DA Rate" valueKey="daDefault" />
            <InputField label="HRA Rate" valueKey="hraDefault" />
            <InputField label="Tax Rate" valueKey="taxDefault" />
          </div>

          {/* ---- Add Dynamic Columns: changes apply immediately ---- */}
          <div className="space-y-4 col-span-2">
            <div className="flex justify-between items-center border-b border-white/10 pb-1">
              <h3 className="text-[#f9ca24] font-semibold text-sm uppercase tracking-wider">Add Dynamic Columns</h3>
              <button
                type="button"
                onClick={addCustomColumn}
                className="text-xs bg-[#f9ca24]/20 hover:bg-[#f9ca24]/40 text-[#f9ca24] px-3 py-1.5 rounded-lg border border-[#f9ca24]/30 font-bold uppercase tracking-tighter"
              >
                + Add Column
              </button>
            </div>

            <div className="space-y-3">
              {columns.map((ca, idx) => {
                const type: ColumnType = ca.type || 'percent';
                return (
                  <div key={ca.id || idx} className="bg-white/5 p-2 rounded-xl border border-white/5 space-y-2">
                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={ca.label}
                        onChange={(e) => updateCustomColumn(ca.id, { label: e.target.value })}
                        className="flex-1 min-w-0 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#fc5c65] placeholder:text-white/20"
                        placeholder="Column name (e.g. Verified)"
                      />
                      <select
                        value={type}
                        onChange={(e) => updateCustomColumn(ca.id, { type: e.target.value as ColumnType })}
                        className="bg-black/40 border border-white/10 rounded-lg px-2 py-2 text-white text-xs outline-none"
                      >
                        <option value="text">Text</option>
                        <option value="choice">Dropdown</option>
                        <option value="percent">Number %</option>
                      </select>
                      {type === 'percent' && (
                        <div className="flex items-center gap-1 bg-black/40 border border-white/10 rounded-lg px-2 py-2 min-w-[70px]">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={ca.rate ? Math.round(ca.rate * 100) : ''}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9]/g, '');
                              updateCustomColumn(ca.id, { rate: val === '' ? 0 : parseInt(val, 10) / 100 });
                            }}
                            className="w-full bg-transparent text-white text-right text-sm outline-none font-mono"
                            placeholder="0"
                          />
                          <span className="text-[#fc5c65] text-xs font-bold">%</span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeCustomColumn(ca.id)}
                        className="p-2 text-red-400 opacity-70 hover:opacity-100"
                        title="Delete Column"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    {type === 'choice' && (
                      <div className="space-y-2 pl-1">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={optionDrafts[ca.id] || ''}
                            onChange={(e) => setOptionDrafts(prev => ({ ...prev, [ca.id]: e.target.value }))}
                            onKeyDown={(e) => e.key === 'Enter' && addOption(ca.id)}
                            placeholder="Type an option and press Enter"
                            className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-[#00ffcc]"
                          />
                          <button
                            type="button"
                            onClick={() => addOption(ca.id)}
                            className="bg-[#00ffcc]/20 hover:bg-[#00ffcc]/40 text-[#00ffcc] px-3 py-2 rounded-lg text-xs font-bold"
                          >
                            Add
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(ca.options || []).map(opt => (
                            <span key={opt} className="flex items-center gap-1 bg-black/40 border border-white/10 rounded-full px-3 py-1 text-white/80 text-xs">
                              {opt}
                              <button type="button" onClick={() => removeOption(ca.id, opt)} className="text-red-400 hover:text-red-300">
                                <X size={12} />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {columns.length === 0 && (
                <div className="text-center py-4 text-white/30 text-xs italic">
                  No extra columns added. Click "+ Add Column" to create one.
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4 col-span-2">
            <h3 className="text-[#f9ca24] font-semibold mb-2 border-b border-white/10 pb-1">Column Labels</h3>
            <div className="grid grid-cols-3 gap-2">
              {(['empNo', 'name', 'job', 'basic', 'da', 'hra', 'allowance', 'gross', 'tax', 'health', 'car', 'net'] as const).map(key => (
                  <LabelInputField key={key} labelKey={key}/>
              ))}
            </div>
          </div>
          <div className="space-y-2 col-span-2">
            <h3 className="text-[#f9ca24] font-semibold mb-2 border-b border-white/10 pb-1">Global Additions</h3>
            <div className="grid grid-cols-3 gap-4">
              <InputField label="Allowance" valueKey="allowanceRate" />
              <InputField label="Health Ins." valueKey="healthRate" />
              <InputField label="Car Ins." valueKey="carRate" />
            </div>
          </div>

          <div className="space-y-3 col-span-2">
            <h3 className="text-[#00ffcc] font-semibold mb-1 border-b border-white/10 pb-1">AI Assistant Settings</h3>

            <div className="bg-[#fd79a8]/5 p-4 rounded-2xl border-2 border-[#fd79a8]/30 shadow-[0_0_20px_rgba(253,121,168,0.1)]">
              <div className="flex justify-between items-center mb-2">
                <label className="text-[#fd79a8] text-[10px] uppercase font-black tracking-widest">Protected Textfile</label>
                <div className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase ${localSettings.geminiApiKey?.length || HARDCODED_GEMINI_KEY ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                  {localSettings.geminiApiKey?.length || HARDCODED_GEMINI_KEY ? 'Key Loaded' : 'Key Missing'}
                </div>
              </div>
              <p className="text-xs text-white/60 mb-3">Your API Key is safely stored inside a protected text file. Click below to view or edit it.</p>

              <button
                type="button"
                onClick={() => {
                  if (!ADMIN_PASSWORD) {
                    setIsFileUnlocked(true);
                  } else {
                    setIsFileUnlocked(false);
                    setFilePassword('');
                  }
                  setShowFileUnlock(true);
                }}
                className="w-full flex items-center justify-center gap-2 bg-[#fd79a8]/20 hover:bg-[#fd79a8]/40 text-[#fd79a8] px-4 py-3 rounded-xl border border-[#fd79a8]/40 font-bold text-[12px] uppercase transition-all shadow-[0_0_15px_rgba(253,121,168,0.2)]"
              >
                {ADMIN_PASSWORD ? <Lock size={16} /> : <FileText size={16} />}
                Open api_key_secret.txt
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-4 mt-6">
          <button
            onClick={handleSave}
            className="bg-[#fc5c65] hover:bg-[#ff7e85] text-[#1a1a2e] rounded-xl font-bold text-sm px-8 py-2.5 transition-colors"
          >
            Save Changes
          </button>
          <button
            onClick={onClose}
            className="bg-transparent border border-[#fc5c65] text-[#fc5c65] hover:bg-[#fc5c65]/10 rounded-xl font-bold text-sm px-8 py-2.5 transition-colors"
          >
            Cancel
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-white/5 flex justify-center">
          <button
            onClick={() => {
              if (confirm("⚠️ Warning: This will delete ALL employees and reset ALL settings. Proceed?")) {
                localStorage.clear();
                window.location.reload();
              }
            }}
            className="text-[10px] text-red-500/50 hover:text-red-500 font-bold uppercase tracking-widest transition-colors"
          >
            Clear All Data & Reset App
          </button>
        </div>
      </motion.div>
    </div>
  );
}
