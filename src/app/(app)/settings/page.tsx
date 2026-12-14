"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useSemesters } from "@/components/SemesterContext";
import { useLanguage } from "@/context/LanguageContext";
import { useUserPrefs, type CampusPortalLink } from "@/context/UserPrefsContext";
import { NexusConnectCard } from "@/components/NexusConnectCard";
import { sanitizeUrl } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  useToast,
} from "@/components/ui";
import {
  DEFAULT_PROVIDER_MODELS,
  fetchAvailableModels,
  getAiConfig,
  getMaskedApiKey,
  maskApiKey,
  saveAiConfig,
  testAiConnection,
  type AiConfig,
  type AiProvider,
  type DiscoveredAiModel,
} from "@/lib/aiService";
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  User,
  Compass,
  ExternalLink,
  Bot,
  KeyRound,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

const emptyForm = {
  id: "" as string | null,
  academic_year: "",
  semester_number: "1",
  label: "",
  is_current: false,
  start_date: "",
  end_date: "",
};

export default function SettingsPage() {
  const router = useRouter();
  const supabase = createClient();
  const toast = useToast();
  const { semesters, refresh, setCurrentSemesterId } = useSemesters();
  const { t } = useLanguage();
  const { prefs, userEmail, loaded: prefsLoaded, saveProfilePrefs, savePortals } = useUserPrefs();

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Profile & Academic Preferences State
  const [fullName, setFullName] = useState("");
  const [program, setProgram] = useState("");
  const [university, setUniversity] = useState("");
  const [targetSks, setTargetSks] = useState("144");
  const [savingProfile, setSavingProfile] = useState(false);

  // Campus Portals Form State
  const [portalLabel, setPortalLabel] = useState("");
  const [portalUrl, setPortalUrl] = useState("");

  // AI BYOK State (Zero-Reveal Policy: raw stored keys are never held in DOM input value)
  const [aiUserId, setAiUserId] = useState("");
  const [aiProvider, setAiProvider] = useState<AiProvider>("gemini");
  const [aiModels, setAiModels] = useState<Partial<Record<AiProvider, string>>>({});
  const [maskedKeys, setMaskedKeys] = useState<Partial<Record<AiProvider, string | null>>>({});
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [testingAi, setTestingAi] = useState(false);
  const [detectingModels, setDetectingModels] = useState(false);
  const [detectedModels, setDetectedModels] = useState<Partial<Record<AiProvider, DiscoveredAiModel[]>>>({});
  const [customModelMode, setCustomModelMode] = useState<Partial<Record<AiProvider, boolean>>>({});

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getUser().then(({ data }) => {
      if (cancelled) return;
      const id = data.user?.id ?? "";
      setAiUserId(id);
      const cfg = getAiConfig(id || undefined);
      setAiProvider(cfg.provider);
      setAiModels(cfg.models);
      setMaskedKeys({
        gemini: getMaskedApiKey("gemini", cfg),
        openrouter: getMaskedApiKey("openrouter", cfg),
        groq: getMaskedApiKey("groq", cfg),
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function isLikelyValidKey(provider: AiProvider, key: string): boolean {
    const k = key.trim();
    if (!k) return false;
    if (provider === "gemini") return k.startsWith("AIza") && k.length >= 30;
    if (provider === "openrouter") return k.startsWith("sk-or-") && k.length >= 24;
    return k.startsWith("gsk_") && k.length >= 24;
  }

  function buildUpdatedConfig(providerOverride?: AiProvider): AiConfig {
    const latest = getAiConfig(aiUserId || undefined);
    const activeProv = providerOverride ?? aiProvider;
    const draft = apiKeyInput.trim();
    return {
      provider: activeProv,
      apiKeys: {
        ...latest.apiKeys,
        ...(draft ? { [activeProv]: draft } : {}),
      },
      models: aiModels,
    };
  }

  function syncMaskedFromConfig(cfg: AiConfig) {
    setMaskedKeys({
      gemini: getMaskedApiKey("gemini", cfg),
      openrouter: getMaskedApiKey("openrouter", cfg),
      groq: getMaskedApiKey("groq", cfg),
    });
  }

  async function handleDetectModels(
    providerOverride?: AiProvider,
    keyOverride?: string,
    silent = false
  ) {
    const prov = providerOverride ?? aiProvider;
    const latest = getAiConfig(aiUserId || undefined);
    const key = (keyOverride ?? apiKeyInput.trim()) || (latest.apiKeys[prov] ?? "");
    setDetectingModels(true);
    try {
      const models = await fetchAvailableModels(prov, key);
      setDetectedModels((prev) => ({ ...prev, [prov]: models }));
      if (!silent) {
        toast.success(t.ai.settings.detectSuccess(models.length));
      }
    } catch (err) {
      if (!silent) {
        const msg = err instanceof Error ? err.message : t.ai.genericError;
        toast.error(`${t.ai.settings.detectError}: ${msg}`);
      }
    } finally {
      setDetectingModels(false);
    }
  }

  useEffect(() => {
    const prov = aiProvider;
    const latest = getAiConfig(aiUserId || undefined);
    const key = apiKeyInput.trim() || (latest.apiKeys[prov] ?? "");
    if (!isLikelyValidKey(prov, key)) return;
    if (detectedModels[prov]?.length) return;
    const timer = setTimeout(() => {
      handleDetectModels(prov, key, true);
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiProvider, apiKeyInput, maskedKeys]);

  function handleSaveAiConfig(e: React.FormEvent) {
    e.preventDefault();
    const next = buildUpdatedConfig();
    saveAiConfig(next, aiUserId || undefined);
    syncMaskedFromConfig(next);
    setApiKeyInput("");
    toast.success(t.ai.settings.savedToast);
  }

  function handleClearAiKey() {
    const latest = getAiConfig(aiUserId || undefined);
    const next: AiConfig = {
      ...latest,
      provider: aiProvider,
      models: aiModels,
      apiKeys: { ...latest.apiKeys, [aiProvider]: "" },
    };
    saveAiConfig(next, aiUserId || undefined);
    syncMaskedFromConfig(next);
    setApiKeyInput("");
    toast.info(t.ai.settings.clearedToast);
  }

  async function handleTestAi() {
    const next = buildUpdatedConfig();
    saveAiConfig(next, aiUserId || undefined);
    syncMaskedFromConfig(next);
    setApiKeyInput("");
    setTestingAi(true);
    try {
      const [res] = await Promise.all([
        testAiConnection(aiUserId || undefined),
        handleDetectModels(aiProvider, next.apiKeys[aiProvider], true),
      ]);
      toast.success(t.ai.settings.testSuccess(res.provider, res.model));
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.ai.genericError;
      toast.error(`${t.ai.settings.testError}: ${msg}`);
    } finally {
      setTestingAi(false);
    }
  }

  useEffect(() => {
    if (!prefsLoaded) return;
    setFullName(prefs.fullName);
    setProgram(prefs.program);
    setUniversity(prefs.university);
    setTargetSks(String(prefs.targetGraduationSks || 144));
  }, [prefsLoaded, prefs.fullName, prefs.program, prefs.university, prefs.targetGraduationSks]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    const res = await saveProfilePrefs({
      fullName,
      university,
      program,
      targetGraduationSks: Number(targetSks) || 144,
    });
    setSavingProfile(false);
    if (!res.ok) {
      toast.error(`${t.settingsPage.profileSaveErr}: ${res.error}`);
      return;
    }
    toast.success(t.settingsPage.profileSaved);
  }

  function handleAddPortal(e: React.FormEvent) {
    e.preventDefault();
    const safe = sanitizeUrl(portalUrl);
    if (!portalLabel.trim() || !safe) {
      toast.error(t.settingsPage.portalInvalid);
      return;
    }
    const next: CampusPortalLink[] = [
      ...prefs.portals,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label: portalLabel.trim(),
        url: safe,
      },
    ];
    savePortals(next);
    setPortalLabel("");
    setPortalUrl("");
    toast.success(t.settingsPage.portalAdded);
  }

  function handleRemovePortal(id: string) {
    savePortals(prefs.portals.filter((p) => p.id !== id));
    toast.info(t.settingsPage.portalRemoved);
  }

  function openCreate() {
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(s: (typeof semesters)[number]) {
    setForm({
      id: s.id,
      academic_year: s.academic_year,
      semester_number: s.semester_number.toString(),
      label: s.label ?? "",
      is_current: s.is_current,
      start_date: s.start_date ?? "",
      end_date: s.end_date ?? "",
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      academic_year: form.academic_year.trim(),
      semester_number: Number(form.semester_number),
      label: form.label.trim() || null,
      is_current: form.is_current,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
    };

    if (form.is_current) {
      const { error: resetCurrentError } = await supabase
        .from("semesters")
        .update({ is_current: false })
        .neq("id", form.id || "00000000-0000-0000-0000-000000000000");
      if (resetCurrentError) {
        toast.error(`${t.settingsPage.toastResetSemesterErr}: ${resetCurrentError.message}`);
        return;
      }
    }

    if (form.id) {
      const { error } = await supabase.from("semesters").update(payload).eq("id", form.id);
      if (error) {
        toast.error(`${t.settingsPage.toastUpdateSemesterErr}: ${error.message}`);
        return;
      }
      toast.success(t.settingsPage.toastSemesterUpdated);
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error(t.common.sessionExpired);
        return;
      }
      const { error } = await supabase.from("semesters").insert({ ...payload, user_id: user.id });
      if (error) {
        toast.error(`${t.settingsPage.toastAddSemesterErr}: ${error.message}`);
        return;
      }
      toast.success(t.settingsPage.toastSemesterAdded);
    }
    setModalOpen(false);
    refresh();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("semesters").delete().eq("id", id);
    if (error) {
      toast.error(`${t.settingsPage.toastDeleteSemesterErr}: ${error.message}`);
      return;
    }
    toast.success(t.settingsPage.toastSemesterDeleted);
    refresh();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.settingsPage.title}
        description={t.settingsPage.desc}
      />

      {/* Profile & Campus Preferences */}
      <Card className="space-y-4">
        <div className="flex items-start gap-2.5 border-b border-slate-800/80 pb-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400 border border-blue-500/30">
            <User size={15} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-100">{t.settingsPage.profileTitle}</h2>
            <p className="text-xs text-slate-400">{t.settingsPage.profileDesc}</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t.settingsPage.fieldFullName}>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.settingsPage.fullNamePlaceholder}
              />
            </Field>
            <Field label={t.settingsPage.fieldProgram}>
              <Input
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                placeholder={t.settingsPage.programPlaceholder}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Field label={t.settingsPage.fieldUniversity}>
                <Input
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder={t.settingsPage.universityPlaceholder}
                />
              </Field>
            </div>
            <div>
              <Field label={t.settingsPage.fieldTargetSks}>
                <Input
                  type="number"
                  min={20}
                  max={300}
                  value={targetSks}
                  onChange={(e) => setTargetSks(e.target.value)}
                  required
                />
              </Field>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={savingProfile} className="w-full sm:w-auto">
              {savingProfile ? t.common.saving : t.settingsPage.saveProfileBtn}
            </Button>
          </div>
        </form>
      </Card>

      {/* Custom Campus Quick Portals */}
      <Card className="space-y-4">
        <div className="flex items-start gap-2.5 border-b border-slate-800/80 pb-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
            <Compass size={15} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-100">{t.settingsPage.portalsTitle}</h2>
            <p className="text-xs text-slate-400">{t.settingsPage.portalsDesc}</p>
          </div>
        </div>

        <form onSubmit={handleAddPortal} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-4">
            <Input
              value={portalLabel}
              onChange={(e) => setPortalLabel(e.target.value)}
              placeholder={t.settingsPage.portalLabelPlaceholder}
              required
            />
          </div>
          <div className="sm:col-span-6">
            <Input
              value={portalUrl}
              onChange={(e) => setPortalUrl(e.target.value)}
              placeholder={t.settingsPage.portalUrlPlaceholder}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="secondary" className="w-full h-full">
              <Plus size={14} /> {t.settingsPage.addPortalBtn}
            </Button>
          </div>
        </form>

        {prefs.portals.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-800 bg-slate-900/40 px-3 py-3 text-xs text-slate-400">
            {t.settingsPage.emptyPortals}
          </p>
        ) : (
          <div className="space-y-2">
            {prefs.portals.map((portal) => (
              <div
                key={portal.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-100 truncate">{portal.label}</p>
                  <a
                    href={sanitizeUrl(portal.url) ?? "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-blue-400 hover:underline inline-flex items-center gap-1 truncate max-w-full"
                  >
                    <span className="truncate">{portal.url}</span>
                    <ExternalLink size={10} className="shrink-0" />
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemovePortal(portal.id)}
                  className="rounded p-1.5 text-slate-400 hover:bg-rose-950/40 hover:text-rose-400 transition cursor-pointer shrink-0"
                  aria-label={t.common.delete}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* AI Assistant (BYOK — Multi-Provider) */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-800/80 pb-3">
          <div className="flex items-start gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400 border border-violet-500/30">
              <Bot size={15} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-100">{t.ai.settings.cardTitle}</h2>
              <p className="text-xs text-slate-400">{t.ai.settings.cardDesc}</p>
            </div>
          </div>
          <Badge color={maskedKeys[aiProvider] ? "emerald" : "zinc"}>
            {maskedKeys[aiProvider]
              ? t.ai.settings.statusConfigured
              : t.ai.settings.statusNotSet}
          </Badge>
        </div>

        <form onSubmit={handleSaveAiConfig} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t.ai.settings.providerLabel}>
              <Select
                value={aiProvider}
                onChange={(e) => {
                  const nextProv = e.target.value as AiProvider;
                  setAiProvider(nextProv);
                  setApiKeyInput("");
                }}
              >
                <option value="gemini">{t.ai.settings.providerGeminiLabel}</option>
                <option value="openrouter">{t.ai.settings.providerOpenRouterLabel}</option>
                <option value="groq">{t.ai.settings.providerGroqLabel}</option>
              </Select>
            </Field>

            <Field label={t.ai.settings.modelLabel}>
              {(() => {
                const prov = aiProvider;
                const currentModel = aiModels[prov] ?? "";
                const modelList = detectedModels[prov] ?? [];
                const inDetectedList = modelList.some((m) => m.id === currentModel);
                const isCustom =
                  Boolean(customModelMode[prov]) ||
                  (currentModel.trim().length > 0 && modelList.length > 0 && !inDetectedList);

                return (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Select
                        value={isCustom ? "__custom__" : currentModel}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "__custom__") {
                            setCustomModelMode((prev) => ({ ...prev, [prov]: true }));
                          } else {
                            setCustomModelMode((prev) => ({ ...prev, [prov]: false }));
                            setAiModels((prev) => ({
                              ...prev,
                              [prov]: val,
                            }));
                          }
                        }}
                      >
                        <option value="">
                          {t.ai.settings.modelDefaultOption(DEFAULT_PROVIDER_MODELS[prov])}
                        </option>
                        {modelList.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                        {currentModel.trim().length > 0 &&
                          modelList.length === 0 &&
                          !isCustom && (
                            <option value={currentModel}>{currentModel}</option>
                          )}
                        <option value="__custom__">{t.ai.settings.customModelOption}</option>
                      </Select>

                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => handleDetectModels()}
                        disabled={
                          detectingModels ||
                          (!apiKeyInput.trim() && !maskedKeys[prov] && prov !== "openrouter")
                        }
                        className="shrink-0"
                        title={t.ai.settings.detectBtn}
                      >
                        <RefreshCw
                          size={14}
                          className={detectingModels ? "animate-spin" : ""}
                        />
                        <span className="hidden sm:inline">
                          {detectingModels
                            ? t.ai.settings.detectingBtn
                            : t.ai.settings.detectBtn}
                        </span>
                      </Button>
                    </div>

                    {isCustom && (
                      <Input
                        value={currentModel}
                        onChange={(e) =>
                          setAiModels((prev) => ({
                            ...prev,
                            [prov]: e.target.value,
                          }))
                        }
                        placeholder={`${t.ai.settings.customModelLabel} (${DEFAULT_PROVIDER_MODELS[prov]})`}
                        className="font-mono text-xs"
                      />
                    )}
                  </div>
                );
              })()}
            </Field>
          </div>

          <Field label={t.ai.settings.apiKeyLabel}>
            <div className="space-y-2">
              {maskedKeys[aiProvider] && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <KeyRound size={14} className="text-emerald-400 shrink-0" />
                    <span className="text-[11px] font-medium text-slate-300">
                      {t.ai.settings.savedKeyPrefixLabel}:
                    </span>
                    <Badge color="emerald" className="font-mono text-[11px]">
                      {apiKeyInput.trim()
                        ? maskApiKey(apiKeyInput)
                        : maskedKeys[aiProvider]}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearAiKey}
                    className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-950/60 transition cursor-pointer"
                  >
                    <Trash2 size={12} />
                    {t.ai.settings.clearBtn}
                  </button>
                </div>
              )}

              <Input
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={
                  maskedKeys[aiProvider]
                    ? t.ai.settings.replaceKeyPlaceholder
                    : t.ai.settings.apiKeyPlaceholder
                }
                className="font-mono text-xs"
              />
            </div>
          </Field>

          <div className="flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-950/20 px-3 py-2 text-[11px] text-emerald-200/90">
            <ShieldCheck size={14} className="text-emerald-400 shrink-0 mt-0.5" />
            <span>{t.ai.settings.byokNotice}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={handleTestAi}
              disabled={testingAi || (!apiKeyInput.trim() && !maskedKeys[aiProvider])}
            >
              {testingAi ? t.ai.settings.testingBtn : t.ai.settings.testBtn}
            </Button>
            <Button type="submit" className="w-full sm:w-auto">
              {t.ai.settings.saveBtn}
            </Button>
          </div>
        </form>
      </Card>

      {/* Semester Catalog */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              {t.settingsPage.semesterCatalogTitle}
            </h2>
            <p className="text-xs text-slate-400">{t.settingsPage.semesterCatalogDesc}</p>
          </div>
          <Button onClick={openCreate} className="w-full sm:w-auto shrink-0">
            <Plus size={15} /> {t.settingsPage.addSemesterBtn}
          </Button>
        </div>

        <div className="space-y-2">
          {semesters.map((s) => (
            <Card
              key={s.id}
              className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 min-w-0"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {s.is_current && (
                  <Star size={15} className="text-amber-400 fill-amber-400 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-100 truncate">
                    {s.label || `${s.academic_year} · ${t.common.semesterLabel} ${s.semester_number}`}
                  </p>
                  <p className="text-xs text-slate-400 font-mono tabular-nums truncate">
                    {s.start_date ?? t.common.tbd} — {s.end_date ?? t.common.tbd}
                  </p>
                </div>
                {s.is_current && <Badge color="blue">{t.settingsPage.activeBadge}</Badge>}
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-slate-800/80 pt-2 sm:border-0 sm:pt-0 shrink-0">
                <button
                  onClick={() => {
                    setCurrentSemesterId(s.id);
                    toast.info(
                      t.settingsPage.switchedSemester(
                        s.label || `${t.common.semesterLabel} ${s.semester_number}`
                      )
                    );
                  }}
                  className="text-xs font-semibold text-blue-400 hover:text-blue-300 transition cursor-pointer px-2 py-1"
                >
                  {t.settingsPage.setActiveBtn}
                </button>
                <button
                  onClick={() => openEdit(s)}
                  className="p-1 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                  title={t.common.edit}
                >
                  <Pencil size={15} />
                </button>
                <button
                  onClick={() => setConfirmDeleteId(s.id)}
                  className="p-1 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                  title={t.common.delete}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </Card>
          ))}
          {semesters.length === 0 && <EmptyState text={t.settingsPage.emptySemesters} />}
        </div>
      </div>

      {/* Nexus OS Link Token */}
      <NexusConnectCard />

      {/* User Account */}
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            {t.settingsPage.accountTitle}
          </p>
          <p className="mt-1 text-sm font-medium text-slate-100">
            {userEmail || t.settingsPage.accountFallback}
          </p>
        </div>
        <Button variant="secondary" onClick={handleLogout} className="w-full sm:w-auto">
          {t.common.logout}
        </Button>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? t.settingsPage.modalEditSemester : t.settingsPage.modalNewSemester}
      >
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t.settingsPage.fieldAcademicYear}>
              <Input
                value={form.academic_year}
                onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
                placeholder="2026/2027"
                required
              />
            </Field>
            <Field label={t.settingsPage.fieldSemesterNumber}>
              <Input
                type="number"
                min={1}
                max={14}
                value={form.semester_number}
                onChange={(e) => setForm({ ...form, semester_number: e.target.value })}
                required
              />
            </Field>
          </div>
          <Field label={t.settingsPage.fieldSemesterLabel}>
            <Input
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder={t.settingsPage.semesterLabelPlaceholder}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t.settingsPage.fieldStartDate}>
              <Input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              />
            </Field>
            <Field label={t.settingsPage.fieldEndDate}>
              <Input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.is_current}
              onChange={(e) => setForm({ ...form, is_current: e.target.checked })}
              className="rounded border-slate-700 bg-[#0B1120] text-blue-600 focus:ring-blue-500"
            />
            {t.settingsPage.isCurrentCheckbox}
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit">{t.settingsPage.saveSemesterBtn}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title={t.settingsPage.deleteSemesterTitle}
        description={t.settingsPage.deleteSemesterDesc}
        confirmLabel={t.settingsPage.deleteSemesterBtn}
        onConfirm={async () => {
          if (confirmDeleteId) await remove(confirmDeleteId);
        }}
      />
    </div>
  );
}
