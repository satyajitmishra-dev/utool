"use client";

import React, { useState, useEffect, useMemo } from "react";
import Papa from "papaparse";
import { toast } from "sonner";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Edit3,
  Eye,
  Globe,
  KeyRound,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Tv,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import type {
  ManagedAdFormat,
  ManagedAdPlacement,
  ManagedAdSettings,
  ManagedNetworkSlug,
  PlacementPosition,
  PlacementStatus,
  ProviderAnalyticsSummary,
  SafeManagedAdNetwork,
} from "@/lib/ads/monetization-types";

type ManagerTab = "overview" | "networks" | "placements" | "editor" | "controls" | "analytics";

interface TechnicalDiagnostics {
  renderAttempts: number;
  scriptAttempts: number;
  loadSuccesses: number;
  scriptFailures: number;
  configFailures: number;
  blockedCount: number;
  byPlacement: { placementId: string; attempts: number; failures: number; lastError: string | null }[];
  eventsScanned: number;
}

interface DashboardResponse {
  success: boolean;
  encryptionConfigured: boolean;
  encryptionWarning: string | null;
  overview: {
    totalNetworks: number;
    activeNetworks: number;
    totalPlacements: number;
    activePlacements: number;
    disabledPlacements: number;
    scriptFailures: number;
    lastSyncedAt: string | null;
    lastSyncStatus: "ok" | "error" | "never";
    lastSyncError: string | null;
  };
  settings: ManagedAdSettings;
  networks: SafeManagedAdNetwork[];
  placements: ManagedAdPlacement[];
  providerAnalytics: ProviderAnalyticsSummary;
  technicalDiagnostics: TechnicalDiagnostics;
}

function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const cls =
    s === "active" || s === "ok"
      ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
      : s === "pending" || s === "pending_config" || s === "paused" || s === "draft"
      ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
      : s === "error"
      ? "bg-red-500/10 text-red-400 border-red-500/20"
      : "bg-muted text-muted-foreground border-border";
  return (
    <span className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${cls}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function AdsManagerClient() {
  const [activeTab, setActiveTab] = useState<ManagerTab>("overview");
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Analytics date filters
  const [startDate, setStartDate] = useState(() => {
    const d = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000);
    return d.toISOString().split("T")[0];
  });
  const [finishDate, setFinishDate] = useState(() => new Date().toISOString().split("T")[0]);

  // Network Modal State
  const [networkModalOpen, setNetworkModalOpen] = useState(false);
  const [editingNetwork, setEditingNetwork] = useState<SafeManagedAdNetwork | null>(null);
  const [netName, setNetName] = useState("");
  const [netSlug, setNetSlug] = useState<ManagedNetworkSlug>("custom");
  const [netPubId, setNetPubId] = useState("");
  const [netDomain, setNetDomain] = useState("utool.in");
  const [netApiBase, setNetApiBase] = useState("");
  const [netDomainId, setNetDomainId] = useState("");
  const [netAllowedHosts, setNetAllowedHosts] = useState("");
  const [netApiKey, setNetApiKey] = useState("");
  const [netNotes, setNetNotes] = useState("");
  const [netEnabled, setNetEnabled] = useState(false);

  // Placement Modal State
  const [placementModalOpen, setPlacementModalOpen] = useState(false);
  const [editingPlacement, setEditingPlacement] = useState<ManagedAdPlacement | null>(null);
  const [plName, setPlName] = useState("");
  const [plExternalId, setPlExternalId] = useState("");
  const [plNetworkId, setPlNetworkId] = useState("adsterra");
  const [plFormat, setPlFormat] = useState<ManagedAdFormat>("banner");
  const [plScriptCode, setPlScriptCode] = useState("");
  const [plDestUrl, setPlDestUrl] = useState("");
  const [plAdUnitId, setPlAdUnitId] = useState("");
  const [plTargetRoutes, setPlTargetRoutes] = useState("/\n/blog/*\n/tools/*");
  const [plExcludedRoutes, setPlExcludedRoutes] = useState("");
  const [plPosition, setPlPosition] = useState<PlacementPosition>("tool-below");
  const [plPriority, setPlPriority] = useState(50);
  const [plDesktop, setPlDesktop] = useState(true);
  const [plMobile, setPlMobile] = useState(true);
  const [plTablet, setPlTablet] = useState(true);
  const [plStartAt, setPlStartAt] = useState("");
  const [plEndAt, setPlEndAt] = useState("");
  const [plNotes, setPlNotes] = useState("");

  // Placement Filter
  const [plFilterNetwork, setPlFilterNetwork] = useState("all");
  const [plFilterStatus, setPlFilterStatus] = useState("all");

  // Publish confirmation modal (for disruptive formats)
  const [publishConfirm, setPublishConfirm] = useState<ManagedAdPlacement | null>(null);
  const [publishAck, setPublishAck] = useState(false);

  // Safe Preview modal
  const [previewPlacement, setPreviewPlacement] = useState<ManagedAdPlacement | null>(null);

  // Script Editor state
  const [editorPlacementId, setEditorPlacementId] = useState("");
  const [editorCode, setEditorCode] = useState("");
  const [editorDestUrl, setEditorDestUrl] = useState("");
  const [editorValidation, setEditorValidation] = useState<any>(null);

  // Global Controls draft
  const [draftSettings, setDraftSettings] = useState<ManagedAdSettings | null>(null);
  const [draftExcludedText, setDraftExcludedText] = useState("");

  const loadDashboard = async (opts?: { sDate?: string; fDate?: string }) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set("startDate", opts?.sDate ?? startDate);
      qs.set("finishDate", opts?.fDate ?? finishDate);
      const res = await fetch(`/api/admin/monetization?${qs}`, { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || `HTTP ${res.status}`);
      }
      const json = (await res.json()) as DashboardResponse;
      setData(json);
      setDraftSettings(json.settings);
      setDraftExcludedText((json.settings.excludedRoutes || []).join("\n"));
      if (!editorPlacementId && json.placements.length > 0) {
        const firstAdsterra = json.placements.find((p) => p.networkId === "adsterra") || json.placements[0];
        setEditorPlacementId(firstAdsterra.id);
        setEditorCode(firstAdsterra.draftScriptCode ?? firstAdsterra.scriptCode ?? "");
        setEditorDestUrl(firstAdsterra.draftDestinationUrl ?? firstAdsterra.destinationUrl ?? "");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to load Ads Manager");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const selectedEditorPlacement = useMemo(
    () => data?.placements.find((p) => p.id === editorPlacementId) || null,
    [data?.placements, editorPlacementId]
  );

  const filteredPlacements = useMemo(() => {
    if (!data) return [];
    return data.placements.filter((p) => {
      if (plFilterNetwork !== "all" && p.networkId !== plFilterNetwork) return false;
      if (plFilterStatus !== "all" && p.status !== plFilterStatus) return false;
      return true;
    });
  }, [data, plFilterNetwork, plFilterStatus]);

  const openNewNetwork = () => {
    setEditingNetwork(null);
    setNetName("");
    setNetSlug("custom");
    setNetPubId("");
    setNetDomain("utool.in");
    setNetApiBase("");
    setNetDomainId("");
    setNetAllowedHosts("");
    setNetApiKey("");
    setNetNotes("");
    setNetEnabled(false);
    setNetworkModalOpen(true);
  };

  const openEditNetwork = (net: SafeManagedAdNetwork) => {
    setEditingNetwork(net);
    setNetName(net.name);
    setNetSlug(net.slug);
    setNetPubId(net.publisherId || "");
    setNetDomain(net.websiteDomain || "utool.in");
    setNetApiBase(net.settings?.apiBaseUrl || "");
    setNetDomainId(net.settings?.domainId || "");
    setNetAllowedHosts((net.settings?.allowedHosts || []).join(", "));
    setNetApiKey(""); // Never prefill secrets!
    setNetNotes(net.settings?.notes || "");
    setNetEnabled(net.enabled);
    setNetworkModalOpen(true);
  };

  const handleSaveNetwork = async () => {
    if (!netName.trim()) {
      toast.error("Network name is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        id: editingNetwork?.id,
        name: netName.trim(),
        slug: netSlug,
        publisherId: netPubId.trim(),
        websiteDomain: netDomain.trim() || "utool.in",
        enabled: netEnabled,
        apiKey: netApiKey.trim() || undefined,
        settings: {
          apiBaseUrl: netApiBase.trim(),
          domainId: netDomainId.trim(),
          allowedHosts: netAllowedHosts
            .split(",")
            .map((h) => h.trim())
            .filter(Boolean),
          notes: netNotes.trim(),
        },
      };
      const res = await fetch("/api/admin/monetization/networks", {
        method: editingNetwork ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      toast.success(editingNetwork ? "Network updated." : "Network added.");
      setNetworkModalOpen(false);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save network");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleNetwork = async (net: SafeManagedAdNetwork) => {
    try {
      const res = await fetch("/api/admin/monetization/networks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: net.id, enabled: !net.enabled }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Toggle failed");
      toast.success(`${net.name} ${!net.enabled ? "enabled" : "disabled"}.`);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Failed to toggle network");
    }
  };

  const handleTestNetwork = async (net: SafeManagedAdNetwork) => {
    const tId = toast.loading(`Testing ${net.name}...`);
    try {
      const res = await fetch("/api/admin/monetization/networks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test", id: net.id }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || json.test?.message || "Test failed");
      toast.success(json.test?.message || "Connection verified.", { id: tId });
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Test failed", { id: tId });
      await loadDashboard();
    }
  };

  const handleDeleteNetwork = async (net: SafeManagedAdNetwork) => {
    if (!confirm(`Remove network "${net.name}"? Active placements must be disabled first.`)) return;
    try {
      const res = await fetch(`/api/admin/monetization/networks?id=${encodeURIComponent(net.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Delete failed");
      toast.success("Network removed.");
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove network");
    }
  };

  const handleRemoveNetworkSecret = async (netId: string) => {
    if (!confirm("Remove stored encrypted API token for this network?")) return;
    try {
      const res = await fetch("/api/admin/monetization/networks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: netId, removeApiKey: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to remove secret");
      toast.success("Stored API credential removed.");
      setNetworkModalOpen(false);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove credential");
    }
  };

  const openNewPlacement = () => {
    setEditingPlacement(null);
    setPlName("");
    setPlExternalId("");
    setPlNetworkId("adsterra");
    setPlFormat("banner");
    setPlScriptCode("");
    setPlDestUrl("");
    setPlAdUnitId("");
    setPlTargetRoutes("/\n/blog/*\n/tools/*");
    setPlExcludedRoutes((data?.settings.excludedRoutes || []).join("\n"));
    setPlPosition("tool-below");
    setPlPriority(50);
    setPlDesktop(true);
    setPlMobile(true);
    setPlTablet(true);
    setPlStartAt("");
    setPlEndAt("");
    setPlNotes("");
    setPlacementModalOpen(true);
  };

  const openEditPlacement = (p: ManagedAdPlacement) => {
    setEditingPlacement(p);
    setPlName(p.name);
    setPlExternalId(p.placementId);
    setPlNetworkId(p.networkId);
    setPlFormat(p.format);
    setPlScriptCode(p.scriptCode || "");
    setPlDestUrl(p.destinationUrl || "");
    setPlAdUnitId(p.adUnitId || "");
    setPlTargetRoutes((p.targetRoutes || []).join("\n"));
    setPlExcludedRoutes((p.excludedRoutes || []).join("\n"));
    setPlPosition(p.position);
    setPlPriority(p.priority);
    setPlDesktop(p.devices.desktop);
    setPlMobile(p.devices.mobile);
    setPlTablet(p.devices.tablet);
    setPlStartAt(p.startAt ? p.startAt.slice(0, 16) : "");
    setPlEndAt(p.endAt ? p.endAt.slice(0, 16) : "");
    setPlNotes(p.notes || "");
    setPlacementModalOpen(true);
  };

  const handleSavePlacement = async () => {
    if (!plName.trim()) {
      toast.error("Placement name is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        id: editingPlacement?.id,
        name: plName.trim(),
        placementId: plExternalId.trim() || undefined,
        networkId: plNetworkId,
        format: plFormat,
        scriptCode: plScriptCode,
        destinationUrl: plDestUrl.trim(),
        adUnitId: plAdUnitId.trim(),
        targetRoutes: plTargetRoutes.split("\n").map((r) => r.trim()).filter(Boolean),
        excludedRoutes: plExcludedRoutes.split("\n").map((r) => r.trim()).filter(Boolean),
        position: plPosition,
        priority: Number(plPriority) || 50,
        devices: { desktop: plDesktop, mobile: plMobile, tablet: plTablet },
        startAt: plStartAt ? new Date(plStartAt).toISOString() : null,
        endAt: plEndAt ? new Date(plEndAt).toISOString() : null,
        notes: plNotes.trim(),
      };
      const res = await fetch("/api/admin/monetization/placements", {
        method: editingPlacement ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save placement");
      toast.success(editingPlacement ? "Placement updated." : "Placement created (disabled by default).");
      setPlacementModalOpen(false);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save placement");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePlacementStatus = async (
    p: ManagedAdPlacement,
    nextStatus: PlacementStatus,
    approvalConfirmed = false
  ) => {
    const isDisruptive = p.format === "popunder" || p.format === "social-bar" || p.format === "smartlink";
    if (nextStatus === "active" && isDisruptive && !approvalConfirmed) {
      setPublishAck(false);
      setPublishConfirm(p);
      return;
    }

    try {
      const res = await fetch("/api/admin/monetization/placements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: p.id,
          status: nextStatus,
          ...(approvalConfirmed ? { requiresApprovalConfirmed: true } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Status update failed");
      toast.success(`"${p.name}" set to ${nextStatus}.`);
      setPublishConfirm(null);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Failed to change placement status");
    }
  };

  const handleDuplicatePlacement = async (id: string) => {
    try {
      const res = await fetch("/api/admin/monetization/placements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate", sourceId: id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Duplicate failed");
      toast.success("Placement duplicated (disabled).");
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Failed to duplicate");
    }
  };

  const handleDeletePlacement = async (p: ManagedAdPlacement) => {
    if (!confirm(`Permanently delete placement "${p.name}" (${p.placementId})?`)) return;
    try {
      const res = await fetch(`/api/admin/monetization/placements?id=${encodeURIComponent(p.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Delete failed");
      toast.success("Placement deleted.");
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete");
    }
  };

  const handleValidateEditor = async () => {
    if (!selectedEditorPlacement) return;
    try {
      const res = await fetch("/api/admin/monetization/placements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "validate",
          networkId: selectedEditorPlacement.networkId,
          format: selectedEditorPlacement.format,
          scriptCode: editorCode,
          destinationUrl: editorDestUrl,
          adUnitId: selectedEditorPlacement.adUnitId,
        }),
      });
      const json = await res.json();
      setEditorValidation(json.validation || null);
      if (json.validation?.valid) toast.success("Configuration validated successfully.");
      else toast.error("Validation found errors. Review warnings below.");
    } catch (err: any) {
      toast.error(err?.message || "Validation failed");
    }
  };

  const handleSaveEditorDraft = async (publishNow = false) => {
    if (!selectedEditorPlacement) return;
    setSaving(true);
    try {
      const body: any = {
        id: selectedEditorPlacement.id,
        draftScriptCode: editorCode,
        draftDestinationUrl: editorDestUrl,
      };
      if (publishNow) {
        body.scriptCode = editorCode;
        body.destinationUrl = editorDestUrl;
        body.reason = "Published updated code from Script Editor";
      }
      const res = await fetch("/api/admin/monetization/placements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      setEditorValidation(json.validation || null);
      toast.success(publishNow ? "Code published to placement config (status unchanged)." : "Draft saved safely.");
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save editor changes");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveGlobalControls = async () => {
    if (!draftSettings) return;
    setSaving(true);
    try {
      const excludedRoutes = draftExcludedText
        .split("\n")
        .map((r) => r.trim())
        .filter(Boolean);
      const res = await fetch("/api/admin/monetization/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draftSettings, excludedRoutes }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      toast.success("Global monetization controls saved and synced.");
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save controls");
    } finally {
      setSaving(false);
    }
  };

  const handleSyncAdsterra = async () => {
    setSyncing(true);
    const tId = toast.loading("Synchronizing Adsterra Publisher API...");
    try {
      const res = await fetch("/api/admin/monetization/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startDate, finishDate, networkId: "adsterra" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Sync failed");
      toast.success(json.message || "Provider analytics synced.", { id: tId });
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Adsterra sync failed", { id: tId });
      await loadDashboard();
    } finally {
      setSyncing(false);
    }
  };

  const handleExportCsv = () => {
    if (!data?.providerAnalytics.byDate.length) {
      toast.warning("No provider-reported analytics rows available to export.");
      return;
    }
    const csv = Papa.unparse(data.providerAnalytics.byDate);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `utool_ad_provider_analytics_${startDate}_${finishDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <RefreshCw className="h-8 w-8 text-primary animate-spin" />
        <p className="text-xs font-semibold text-muted-foreground">Loading Ads Manager &amp; migrating legacy settings…</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        Unable to load Ads Manager. Check server logs and Firestore connection.
      </div>
    );
  }

  const { overview, providerAnalytics, technicalDiagnostics } = data;

  const tabs: { id: ManagerTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "overview", label: "Overview", icon: Activity },
    { id: "networks", label: "Ad Networks", icon: Globe },
    { id: "placements", label: "Placements", icon: Layers },
    { id: "editor", label: "Script Editor", icon: Code2 },
    { id: "controls", label: "Global Controls", icon: Sliders },
    { id: "analytics", label: "Analytics & Sync", icon: BarChart3 },
  ];

  return (
    <div className="py-8 px-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-border pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
              <Tv className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-foreground">
                Monetization → Ads Manager
              </h1>
              <p className="text-xs text-muted-foreground">
                Centralized Google AdSense + Adsterra control center with encrypted credentials and strict consent enforcement.
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => loadDashboard()} disabled={loading} className="rounded-xl">
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            variant={data.settings.emergencyKillSwitch ? "primary" : "destructive"}
            size="sm"
            onClick={async () => {
              const nextKill = !data.settings.emergencyKillSwitch;
              if (nextKill && !confirm("Activate Emergency Shutdown? All ad scripts will be blocked immediately.")) return;
              const res = await fetch("/api/admin/monetization/settings", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ emergencyKillSwitch: nextKill }),
              });
              if (res.ok) {
                toast.success(nextKill ? "Emergency shutdown activated." : "Emergency shutdown cleared.");
                loadDashboard();
              } else {
                toast.error("Failed to toggle emergency shutdown.");
              }
            }}
            className="rounded-xl"
          >
            <AlertOctagon className="h-3.5 w-3.5 mr-1.5" />
            {data.settings.emergencyKillSwitch ? "Clear Shutdown" : "Emergency Stop"}
          </Button>
        </div>
      </div>

      {/* Encryption Setup Warning */}
      {!data.encryptionConfigured && (
        <div className="p-4 rounded-2xl border border-amber-500/35 bg-amber-500/10 text-xs text-amber-200 flex items-start gap-2.5">
          <KeyRound className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <div>
            <p className="font-bold text-amber-300">Encryption Key Not Configured</p>
            <p className="mt-0.5 leading-relaxed">{data.encryptionWarning}</p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-border gap-1 overflow-x-auto pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 border-b-2 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ================= TAB: OVERVIEW ================= */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-xs flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
            <div className="space-y-1">
              <p className="font-bold text-foreground">AdSense + Adsterra Coexistence Reminder</p>
              <p className="text-muted-foreground leading-relaxed">
                Your three imported Adsterra placements (<strong>Popunder_1</strong>, <strong>Smartlink_1</strong>, <strong>SocialBar_1</strong>) are intentionally <strong>DISABLED</strong>. Activating pop-unders or floating overlays while Google AdSense is reviewing <code className="font-mono">utool.in</code> can hurt approval or violate AdSense policies.
              </p>
            </div>
          </div>

          {/* Inventory KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: "Total Networks", value: overview.totalNetworks },
              { label: "Active Networks", value: overview.activeNetworks, cls: "text-emerald-500" },
              { label: "Total Placements", value: overview.totalPlacements },
              { label: "Active Placements", value: overview.activePlacements, cls: "text-emerald-500" },
              { label: "Disabled / Draft", value: overview.disabledPlacements, cls: "text-amber-500" },
              { label: "Script Failures", value: overview.scriptFailures, cls: overview.scriptFailures > 0 ? "text-red-400" : "text-foreground" },
            ].map((k) => (
              <GlassCard key={k.label} hover={false} className="p-4 border border-border bg-card/40">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">{k.label}</span>
                <span className={`text-2xl font-black mt-2 block ${k.cls || "text-foreground"}`}>{k.value}</span>
              </GlassCard>
            ))}
          </div>

          {/* Provider-Reported Revenue KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: "Provider Impressions", value: providerAnalytics.hasProviderData ? providerAnalytics.impressions.toLocaleString() : "Not synced" },
              { label: "Provider Clicks", value: providerAnalytics.hasProviderData ? providerAnalytics.clicks.toLocaleString() : "Not synced" },
              { label: "Provider CTR", value: providerAnalytics.hasProviderData ? `${providerAnalytics.ctr}%` : "—" },
              { label: "Provider CPM", value: providerAnalytics.hasProviderData ? `$${providerAnalytics.cpm.toFixed(3)}` : "—" },
              { label: "Provider Revenue", value: providerAnalytics.hasProviderData ? `$${providerAnalytics.revenue.toFixed(2)}` : "—" },
            ].map((k) => (
              <GlassCard key={k.label} hover={false} className="p-5 border border-border bg-card/30">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">{k.label}</span>
                <span className="text-xl font-black mt-2 block text-foreground">{k.value}</span>
                <span className="text-[10px] text-muted-foreground block mt-1">
                  {providerAnalytics.hasProviderData ? "Adsterra API reported" : "Connect API token to sync"}
                </span>
              </GlassCard>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sync Status */}
            <GlassCard hover={false} className="p-5 border border-border bg-card/30 space-y-3 text-xs">
              <h3 className="font-bold text-foreground flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-primary" /> Synchronization Status
              </h3>
              <div className="flex items-center justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Status</span>
                <StatusBadge status={overview.lastSyncStatus} />
              </div>
              <div className="flex items-center justify-between border-b border-border/50 pb-2">
                <span className="text-muted-foreground">Last Synced</span>
                <span className="font-mono text-foreground">
                  {overview.lastSyncedAt ? new Date(overview.lastSyncedAt).toLocaleString() : "Never"}
                </span>
              </div>
              {overview.lastSyncError && (
                <p className="text-red-400 text-[11px] bg-red-500/10 border border-red-500/20 rounded-xl p-2.5">
                  {overview.lastSyncError}
                </p>
              )}
              <Button variant="outline" size="sm" onClick={handleSyncAdsterra} disabled={syncing} className="rounded-xl">
                {syncing ? "Syncing..." : "Sync Adsterra API Now"}
              </Button>
            </GlassCard>

            {/* Adsterra Validation Checklist */}
            <GlassCard hover={false} className="p-5 border border-border bg-card/30 space-y-3 text-xs">
              <h3 className="font-bold text-foreground flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" /> Pre-Activation Validation Checklist
              </h3>
              <ul className="space-y-2 text-muted-foreground">
                {[
                  "Domain utool.in is verified and Active in your Adsterra Publisher dashboard.",
                  "Popunder_1 (32964373), Smartlink_1 (32964374), and SocialBar_1 (32964375) show Active status in Adsterra.",
                  "AD_SECRETS_ENCRYPTION_KEY is set on your production host if storing API tokens.",
                  "Verify Google AdSense approval status before enabling pop-unders or overlays on the same routes.",
                  "Confirm cookie consent blocks ad scripts until advertising consent is granted.",
                  "Verify Smartlink renders only as a labeled Sponsored Link — never over tool/download buttons.",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>
          </div>
        </div>
      )}

      {/* ================= TAB: AD NETWORKS ================= */}
      {activeTab === "networks" && (
        <div className="space-y-5">
          <div className="flex justify-between items-center">
            <p className="text-xs text-muted-foreground">
              Manage ad providers and store encrypted Publisher API tokens (AES-256-GCM, masked in browser).
            </p>
            <Button variant="primary" size="sm" onClick={openNewNetwork} className="rounded-xl">
              <Plus className="h-4 w-4 mr-1" /> Add Network
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.networks.map((net) => (
              <GlassCard key={net.id} hover={false} className="p-5 border border-border bg-card/40 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-foreground">{net.name}</h3>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {net.slug} · {net.websiteDomain}
                      </span>
                    </div>
                    <StatusBadge status={net.enabled ? "active" : net.integrationStatus} />
                  </div>

                  <div className="text-xs space-y-1.5 border-t border-border/50 pt-3">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Publisher ID</span>
                      <span className="font-mono text-foreground truncate max-w-[160px]">{net.publisherId || "—"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">API Token</span>
                      <span className="font-mono text-foreground">
                        {net.hasApiKey ? net.apiKeyMasked || "Configured" : "Not set"}
                      </span>
                    </div>
                    {net.lastTestMessage && (
                      <p className={`text-[10.5px] p-2 rounded-lg border ${net.lastTestStatus === "ok" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500" : "bg-red-500/10 border-red-500/20 text-red-400"}`}>
                        {net.lastTestMessage}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
                  <Button size="sm" variant="outline" onClick={() => handleToggleNetwork(net)} className="h-8 text-xs rounded-lg">
                    {net.enabled ? <PauseCircle className="h-3.5 w-3.5 mr-1" /> : <PlayCircle className="h-3.5 w-3.5 mr-1" />}
                    {net.enabled ? "Disable" : "Enable"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openEditNetwork(net)} className="h-8 text-xs rounded-lg">
                    <Edit3 className="h-3.5 w-3.5 mr-1" /> Edit
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleTestNetwork(net)} className="h-8 text-xs rounded-lg">
                    Test
                  </Button>
                  {net.slug !== "adsense" && (
                    <Button size="sm" variant="ghost" onClick={() => handleDeleteNetwork(net)} className="h-8 text-xs text-red-400 hover:bg-red-500/10 ml-auto">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB: PLACEMENTS ================= */}
      {activeTab === "placements" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={plFilterNetwork}
                onChange={(e) => setPlFilterNetwork(e.target.value)}
                className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-semibold"
              >
                <option value="all">All Networks</option>
                {data.networks.map((n) => (
                  <option key={n.id} value={n.id}>{n.name}</option>
                ))}
              </select>
              <select
                value={plFilterStatus}
                onChange={(e) => setPlFilterStatus(e.target.value)}
                className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-semibold"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
                <option value="paused">Paused</option>
                <option value="pending_config">Pending Config</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <Button variant="primary" size="sm" onClick={openNewPlacement} className="rounded-xl">
              <Plus className="h-4 w-4 mr-1" /> Add Placement
            </Button>
          </div>

          <div className="rounded-2xl border border-border bg-card/30 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-3 px-4">Placement</th>
                    <th className="py-3 px-4">Network / Format</th>
                    <th className="py-3 px-4">Routes &amp; Position</th>
                    <th className="py-3 px-4">Devices</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredPlacements.map((p) => (
                    <tr key={p.id} className="hover:bg-muted/20">
                      <td className="py-3 px-4">
                        <div className="font-bold text-foreground">{p.name}</div>
                        <div className="font-mono text-[10px] text-muted-foreground">ID: {p.placementId}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-foreground capitalize">{p.networkId}</span>
                        <span className="block font-mono text-[10px] text-muted-foreground">{p.format}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[11px] text-foreground">{p.targetRoutes.join(", ")}</span>
                        <span className="block text-[10px] text-muted-foreground">{p.position} · p{p.priority}</span>
                      </td>
                      <td className="py-3 px-4 text-[10px] font-mono text-muted-foreground">
                        {[p.devices.desktop && "D", p.devices.tablet && "T", p.devices.mobile && "M"].filter(Boolean).join("/") || "None"}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button size="sm" variant="ghost" className="h-7 px-2" title="Safe Preview" onClick={() => setPreviewPlacement(p)}>
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 px-2" title="Edit" onClick={() => openEditPlacement(p)}>
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 px-2" title="Duplicate" onClick={() => handleDuplicatePlacement(p.id)}>
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          {p.status === "active" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-[10px]"
                              onClick={() => handleUpdatePlacementStatus(p, "paused")}
                            >
                              Pause
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-[10px] text-emerald-500 border-emerald-500/30"
                              onClick={() => handleUpdatePlacementStatus(p, "active")}
                            >
                              Publish
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-red-400 hover:bg-red-500/10"
                            onClick={() => handleDeletePlacement(p)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredPlacements.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-muted-foreground">
                        No placements match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB: SCRIPT EDITOR ================= */}
      {activeTab === "editor" && (
        <div className="space-y-5 max-w-4xl">
          <div className="p-4 rounded-2xl border border-border bg-card/30 text-xs text-muted-foreground">
            Scripts pasted here are validated statically on the server and are <strong>never executed</strong> inside the admin panel or preview. Only approved external HTTPS <code className="font-mono">&lt;script src=&quot;...&quot;&gt;&lt;/script&gt;</code> tags are injected on public pages when enabled.
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
              Select Placement to Edit
            </label>
            <select
              value={editorPlacementId}
              onChange={(e) => {
                const next = data.placements.find((p) => p.id === e.target.value);
                setEditorPlacementId(e.target.value);
                setEditorCode(next?.draftScriptCode ?? next?.scriptCode ?? "");
                setEditorDestUrl(next?.draftDestinationUrl ?? next?.destinationUrl ?? "");
                setEditorValidation(null);
              }}
              className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs font-semibold"
            >
              {data.placements.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.networkId} · {p.format} · {p.placementId}) — {p.status}
                </option>
              ))}
            </select>
          </div>

          {selectedEditorPlacement && (
            <GlassCard hover={false} className="p-6 border border-border bg-card/30 space-y-4">
              {selectedEditorPlacement.format === "smartlink" ? (
                <div className="space-y-2">
                  <label className="text-[11px] font-bold uppercase text-muted-foreground block">
                    Smartlink Destination URL (HTTPS)
                  </label>
                  <input
                    type="url"
                    value={editorDestUrl}
                    onChange={(e) => setEditorDestUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 rounded-xl border border-border bg-background px-3 font-mono text-xs"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-[11px] font-bold uppercase text-muted-foreground block">
                    Official Publisher Script Code
                  </label>
                  <textarea
                    rows={6}
                    value={editorCode}
                    onChange={(e) => setEditorCode(e.target.value)}
                    placeholder='<script data-cfasync="false" src="https://..."></script>'
                    className="w-full rounded-xl border border-border bg-background p-3 font-mono text-xs"
                  />
                </div>
              )}

              {editorValidation && (
                <div className={`p-4 rounded-xl border text-xs space-y-2 ${editorValidation.valid ? "bg-emerald-500/10 border-emerald-500/30" : "bg-red-500/10 border-red-500/30"}`}>
                  <p className="font-bold">{editorValidation.valid ? "Valid Configuration" : "Validation Errors"}</p>
                  {editorValidation.errors?.map((e: string, i: number) => (
                    <p key={i} className="text-red-400">• {e}</p>
                  ))}
                  {editorValidation.warnings?.map((w: string, i: number) => (
                    <p key={i} className="text-amber-500">⚠ {w}</p>
                  ))}
                  {editorValidation.parsedScript && (
                    <pre className="bg-background/80 p-2 rounded-lg font-mono text-[10px] overflow-x-auto">
                      {JSON.stringify(editorValidation.parsedScript, null, 2)}
                    </pre>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={handleValidateEditor} className="rounded-xl">
                  Validate Config
                </Button>
                <Button variant="outline" size="sm" disabled={saving} onClick={() => handleSaveEditorDraft(false)} className="rounded-xl">
                  Save Draft
                </Button>
                <Button variant="primary" size="sm" disabled={saving} onClick={() => handleSaveEditorDraft(true)} className="rounded-xl">
                  <Save className="h-3.5 w-3.5 mr-1.5" /> Apply Code to Placement
                </Button>
              </div>
            </GlassCard>
          )}
        </div>
      )}

      {/* ================= TAB: GLOBAL CONTROLS ================= */}
      {activeTab === "controls" && draftSettings && (
        <div className="space-y-6 max-w-3xl">
          <GlassCard hover={false} className="p-6 border border-border bg-card/30 space-y-5">
            {[
              { key: "globalEnabled", label: "Global Ads Enabled", desc: "Master switch — turning OFF blocks all ad scripts without redeployment." },
              { key: "emergencyKillSwitch", label: "Emergency Shutdown Kill Switch", desc: "Immediately halts all ad script loading across the site." },
              { key: "showToGuests", label: "Show Ads to Guest Visitors", desc: "Allow eligible placements for signed-out visitors." },
              { key: "showToLoggedIn", label: "Show Ads to Logged-In Free Users", desc: "Allow eligible placements for authenticated free-tier users." },
              { key: "showToPro", label: "Show Ads to Pro / Enterprise Users", desc: "Keep OFF to preserve ad-free Pro subscriptions." },
              { key: "requireConsentBeforeAds", label: "Require Advertising Consent Before Loading Scripts", desc: "Blocks non-essential ad scripts until visitor grants advertising consent." },
              { key: "syncEnabled", label: "Enable Scheduled API Sync (/api/cron/ad-sync)", desc: "Allows cron-triggered synchronization of Adsterra Publisher API reports." },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-4 border-b border-border/50 pb-4 last:border-b-0">
                <div>
                  <h4 className="text-xs font-bold text-foreground">{item.label}</h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean((draftSettings as any)[item.key])}
                  onChange={(e) => setDraftSettings({ ...draftSettings, [item.key]: e.target.checked })}
                  className="h-5 w-10 appearance-none bg-muted rounded-full checked:bg-primary border border-border relative before:absolute before:h-4 before:w-4 before:rounded-full before:bg-card before:top-0.5 before:left-0.5 before:transition-all checked:before:left-5.5 cursor-pointer shrink-0"
                />
              </div>
            ))}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Frequency Cap</label>
                <input
                  type="number"
                  value={draftSettings.frequencyCap}
                  onChange={(e) => setDraftSettings({ ...draftSettings, frequencyCap: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                  className="w-full h-9 rounded-xl border border-border bg-background px-3 text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Entry Delay (sec)</label>
                <input
                  type="number"
                  value={draftSettings.sessionMinDelay}
                  onChange={(e) => setDraftSettings({ ...draftSettings, sessionMinDelay: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                  className="w-full h-9 rounded-xl border border-border bg-background px-3 text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Sync Interval (hrs)</label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={draftSettings.syncIntervalHours}
                  onChange={(e) => setDraftSettings({ ...draftSettings, syncIntervalHours: Math.max(1, Math.min(24, parseInt(e.target.value, 10) || 6)) })}
                  className="w-full h-9 rounded-xl border border-border bg-background px-3 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase text-muted-foreground block">
                Global Excluded Routes (One Pattern Per Line)
              </label>
              <textarea
                rows={6}
                value={draftExcludedText}
                onChange={(e) => setDraftExcludedText(e.target.value)}
                className="w-full rounded-xl border border-border bg-background p-3 font-mono text-xs"
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="primary" disabled={saving} onClick={handleSaveGlobalControls} className="rounded-xl">
                <Save className="h-4 w-4 mr-1.5" /> {saving ? "Saving..." : "Save Global Controls"}
              </Button>
            </div>
          </GlassCard>
        </div>
      )}

      {/* ================= TAB: ANALYTICS & SYNC ================= */}
      {activeTab === "analytics" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end gap-3 bg-card/30 border border-border rounded-2xl p-4">
            <div>
              <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Start Date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 rounded-xl border border-border bg-background px-3 text-xs" />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">End Date</label>
              <input type="date" value={finishDate} onChange={(e) => setFinishDate(e.target.value)} className="h-9 rounded-xl border border-border bg-background px-3 text-xs" />
            </div>
            <Button variant="outline" size="sm" onClick={() => loadDashboard({ sDate: startDate, fDate: finishDate })} className="h-9 rounded-xl">
              Apply Dates
            </Button>
            <Button variant="primary" size="sm" onClick={handleSyncAdsterra} disabled={syncing} className="h-9 rounded-xl">
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${syncing ? "animate-spin" : ""}`} />
              Sync Adsterra API
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportCsv} className="h-9 rounded-xl ml-auto">
              <Download className="h-3.5 w-3.5 mr-1.5" /> Export CSV
            </Button>
          </div>

          {/* Section 1: Provider-Reported */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-foreground">
              1. Provider-Reported Monetization Analytics (Adsterra Publisher API)
            </h3>
            {!providerAnalytics.hasProviderData ? (
              <GlassCard hover={false} className="p-8 text-center text-xs text-muted-foreground border border-dashed border-border">
                No provider-reported analytics synced for this date range yet. Configure your encrypted Adsterra API token in the <strong>Ad Networks</strong> tab and click <strong>Sync Adsterra API</strong>.
              </GlassCard>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <GlassCard hover={false} className="p-5 border border-border bg-card/30 overflow-x-auto">
                  <h4 className="text-xs font-bold mb-3">By Placement</h4>
                  <table className="w-full text-xs text-left">
                    <thead className="text-[10px] uppercase text-muted-foreground border-b border-border">
                      <tr>
                        <th className="py-2">Placement ID</th>
                        <th className="py-2 text-right">Impressions</th>
                        <th className="py-2 text-right">Clicks</th>
                        <th className="py-2 text-right">CPM</th>
                        <th className="py-2 text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50 font-mono">
                      {providerAnalytics.byPlacement.map((row) => (
                        <tr key={row.placementId}>
                          <td className="py-2">{row.placementId}</td>
                          <td className="py-2 text-right">{row.impressions.toLocaleString()}</td>
                          <td className="py-2 text-right">{row.clicks.toLocaleString()}</td>
                          <td className="py-2 text-right">${row.cpm.toFixed(3)}</td>
                          <td className="py-2 text-right text-emerald-500">${row.revenue.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </GlassCard>

                <GlassCard hover={false} className="p-5 border border-border bg-card/30 overflow-x-auto">
                  <h4 className="text-xs font-bold mb-3">By Country</h4>
                  {providerAnalytics.byCountry.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No country breakdown returned for this range.</p>
                  ) : (
                    <table className="w-full text-xs text-left">
                      <thead className="text-[10px] uppercase text-muted-foreground border-b border-border">
                        <tr>
                          <th className="py-2">Country</th>
                          <th className="py-2 text-right">Impressions</th>
                          <th className="py-2 text-right">Clicks</th>
                          <th className="py-2 text-right">Revenue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50 font-mono">
                        {providerAnalytics.byCountry.slice(0, 15).map((row) => (
                          <tr key={row.country}>
                            <td className="py-2">{row.country}</td>
                            <td className="py-2 text-right">{row.impressions.toLocaleString()}</td>
                            <td className="py-2 text-right">{row.clicks.toLocaleString()}</td>
                            <td className="py-2 text-right text-emerald-500">${row.revenue.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </GlassCard>
              </div>
            )}
          </div>

          {/* Section 2: Internal Technical Diagnostics */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-foreground">
              2. Internal Technical Loading Diagnostics (Non-Billable)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: "Render Attempts", value: technicalDiagnostics.renderAttempts },
                { label: "Script Attempts", value: technicalDiagnostics.scriptAttempts },
                { label: "Load Successes", value: technicalDiagnostics.loadSuccesses, cls: "text-emerald-500" },
                { label: "Script Failures", value: technicalDiagnostics.scriptFailures, cls: "text-red-400" },
                { label: "Config Errors", value: technicalDiagnostics.configFailures, cls: "text-amber-500" },
              ].map((m) => (
                <GlassCard key={m.label} hover={false} className="p-4 border border-border bg-card/30">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">{m.label}</span>
                  <span className={`text-xl font-black mt-1 block ${m.cls || "text-foreground"}`}>{m.value.toLocaleString()}</span>
                </GlassCard>
              ))}
            </div>
            {technicalDiagnostics.byPlacement.length > 0 && (
              <GlassCard hover={false} className="p-5 border border-border bg-card/30 overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-[10px] uppercase text-muted-foreground border-b border-border">
                    <tr>
                      <th className="py-2">Placement</th>
                      <th className="py-2 text-right">Attempts</th>
                      <th className="py-2 text-right">Failures</th>
                      <th className="py-2">Last Error</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {technicalDiagnostics.byPlacement.map((row) => (
                      <tr key={row.placementId}>
                        <td className="py-2 font-mono">{row.placementId}</td>
                        <td className="py-2 text-right font-mono">{row.attempts}</td>
                        <td className="py-2 text-right font-mono text-red-400">{row.failures}</td>
                        <td className="py-2 text-muted-foreground">{row.lastError || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </GlassCard>
            )}
          </div>
        </div>
      )}

      {/* ================= MODALS ================= */}
      {/* Network Modal */}
      {networkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">{editingNetwork ? `Edit ${editingNetwork.name}` : "Add Ad Network"}</h3>
              <button onClick={() => setNetworkModalOpen(false)} className="p-1 text-muted-foreground hover:text-foreground cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Network Name</label>
                  <input value={netName} onChange={(e) => setNetName(e.target.value)} className="w-full h-9 rounded-xl border border-border bg-background px-3" />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Provider Slug</label>
                  <select value={netSlug} disabled={Boolean(editingNetwork)} onChange={(e) => setNetSlug(e.target.value as ManagedNetworkSlug)} className="w-full h-9 rounded-xl border border-border bg-background px-3">
                    <option value="adsense">adsense</option>
                    <option value="adsterra">adsterra</option>
                    <option value="admanager">admanager</option>
                    <option value="medianet">medianet</option>
                    <option value="custom">custom</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Publisher ID</label>
                  <input value={netPubId} onChange={(e) => setNetPubId(e.target.value)} className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono" />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Website Domain</label>
                  <input value={netDomain} onChange={(e) => setNetDomain(e.target.value)} className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">API Base URL (optional)</label>
                  <input value={netApiBase} onChange={(e) => setNetApiBase(e.target.value)} placeholder="https://api3.adsterratools.com/publisher" className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono" />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">API Domain ID (optional)</label>
                  <input value={netDomainId} onChange={(e) => setNetDomainId(e.target.value)} className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono" />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">
                  Encrypted API Token {editingNetwork?.hasApiKey ? `(currently ${editingNetwork.apiKeyMasked})` : ""}
                </label>
                <input
                  type="password"
                  value={netApiKey}
                  onChange={(e) => setNetApiKey(e.target.value)}
                  placeholder={editingNetwork?.hasApiKey ? "Leave blank to keep existing token" : "Enter Publisher API token"}
                  autoComplete="new-password"
                  className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono"
                />
                {editingNetwork?.hasApiKey && (
                  <button type="button" onClick={() => handleRemoveNetworkSecret(editingNetwork.id)} className="text-[10px] text-red-400 hover:underline mt-1 cursor-pointer">
                    Remove stored token
                  </button>
                )}
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Allowed Script Hosts (comma-separated)</label>
                <input value={netAllowedHosts} onChange={(e) => setNetAllowedHosts(e.target.value)} placeholder="abscloud.org, bauval.org, araplhn.org" className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Notes</label>
                <textarea rows={2} value={netNotes} onChange={(e) => setNetNotes(e.target.value)} className="w-full rounded-xl border border-border bg-background p-2.5" />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={netEnabled} onChange={(e) => setNetEnabled(e.target.checked)} className="h-4 w-4 accent-primary" />
                <span className="font-semibold">Network Enabled</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setNetworkModalOpen(false)}>Cancel</Button>
              <Button variant="primary" size="sm" disabled={saving} onClick={handleSaveNetwork}>
                {saving ? "Saving..." : "Save Network"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Placement Modal */}
      {placementModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">{editingPlacement ? `Edit ${editingPlacement.name}` : "Add Ad Placement"}</h3>
              <button onClick={() => setPlacementModalOpen(false)} className="p-1 text-muted-foreground hover:text-foreground cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Placement Name</label>
                <input value={plName} onChange={(e) => setPlName(e.target.value)} className="w-full h-9 rounded-xl border border-border bg-background px-3" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Placement ID</label>
                <input value={plExternalId} onChange={(e) => setPlExternalId(e.target.value)} placeholder="e.g. 32964373" className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Ad Network</label>
                <select value={plNetworkId} onChange={(e) => setPlNetworkId(e.target.value)} className="w-full h-9 rounded-xl border border-border bg-background px-3">
                  {data.networks.map((n) => (
                    <option key={n.id} value={n.id}>{n.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Ad Format</label>
                <select value={plFormat} onChange={(e) => setPlFormat(e.target.value as ManagedAdFormat)} className="w-full h-9 rounded-xl border border-border bg-background px-3">
                  <option value="banner">banner</option>
                  <option value="native">native</option>
                  <option value="popunder">popunder</option>
                  <option value="smartlink">smartlink</option>
                  <option value="social-bar">social-bar</option>
                  <option value="custom-script">custom-script</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Position</label>
                <select value={plPosition} onChange={(e) => setPlPosition(e.target.value as PlacementPosition)} className="w-full h-9 rounded-xl border border-border bg-background px-3">
                  <option value="below-hero">below-hero</option>
                  <option value="between-sections">between-sections</option>
                  <option value="category-inline">category-inline</option>
                  <option value="blog-inline">blog-inline</option>
                  <option value="tool-below">tool-below</option>
                  <option value="tool-sidebar">tool-sidebar</option>
                  <option value="sponsored-link">sponsored-link</option>
                  <option value="body-end">body-end</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Priority (lower = first)</label>
                <input type="number" value={plPriority} onChange={(e) => setPlPriority(parseInt(e.target.value, 10) || 50)} className="w-full h-9 rounded-xl border border-border bg-background px-3" />
              </div>

              {plFormat === "smartlink" ? (
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Destination URL (HTTPS)</label>
                  <input value={plDestUrl} onChange={(e) => setPlDestUrl(e.target.value)} className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono" />
                </div>
              ) : (
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Official Script Code</label>
                  <textarea rows={3} value={plScriptCode} onChange={(e) => setPlScriptCode(e.target.value)} className="w-full rounded-xl border border-border bg-background p-2.5 font-mono" />
                </div>
              )}

              {(plFormat === "banner" || plFormat === "native") && (
                <div className="sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">AdSense Slot ID (numeric)</label>
                  <input value={plAdUnitId} onChange={(e) => setPlAdUnitId(e.target.value)} className="w-full h-9 rounded-xl border border-border bg-background px-3 font-mono" />
                </div>
              )}

              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Target Routes (1/line)</label>
                <textarea rows={3} value={plTargetRoutes} onChange={(e) => setPlTargetRoutes(e.target.value)} className="w-full rounded-xl border border-border bg-background p-2 font-mono" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Excluded Routes (1/line)</label>
                <textarea rows={3} value={plExcludedRoutes} onChange={(e) => setPlExcludedRoutes(e.target.value)} className="w-full rounded-xl border border-border bg-background p-2 font-mono" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Start Schedule (optional)</label>
                <input type="datetime-local" value={plStartAt} onChange={(e) => setPlStartAt(e.target.value)} className="w-full h-9 rounded-xl border border-border bg-background px-3" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">End Schedule (optional)</label>
                <input type="datetime-local" value={plEndAt} onChange={(e) => setPlEndAt(e.target.value)} className="w-full h-9 rounded-xl border border-border bg-background px-3" />
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={plDesktop} onChange={(e) => setPlDesktop(e.target.checked)} className="accent-primary" /> Desktop</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={plTablet} onChange={(e) => setPlTablet(e.target.checked)} className="accent-primary" /> Tablet</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={plMobile} onChange={(e) => setPlMobile(e.target.checked)} className="accent-primary" /> Mobile</label>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Notes</label>
                <textarea rows={2} value={plNotes} onChange={(e) => setPlNotes(e.target.value)} className="w-full rounded-xl border border-border bg-background p-2" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setPlacementModalOpen(false)}>Cancel</Button>
              <Button variant="primary" size="sm" disabled={saving} onClick={handleSavePlacement}>
                {saving ? "Saving..." : "Save Placement"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirmation Modal for Disruptive Formats */}
      {publishConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <div className="bg-card border border-amber-500/40 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl text-xs">
            <h3 className="text-base font-extrabold flex items-center gap-2 text-amber-500">
              <AlertTriangle className="h-5 w-5" /> Confirm Publishing {publishConfirm.name}
            </h3>
            <p className="text-muted-foreground leading-relaxed">
              This is a <strong>{publishConfirm.format}</strong> placement ({publishConfirm.placementId}). Activating pop-unders, floating social bars, or Smartlink promotions can disrupt user experience and risk Google AdSense policy violations if served together.
            </p>
            <label className="flex items-start gap-2 cursor-pointer bg-muted/40 p-3 rounded-xl border border-border">
              <input type="checkbox" checked={publishAck} onChange={(e) => setPublishAck(e.target.checked)} className="mt-0.5 accent-primary" />
              <span>I confirm this placement is approved and active in my Adsterra account, tested on utool.in, and I accept the UX/AdSense policy implications.</span>
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setPublishConfirm(null)}>Cancel</Button>
              <Button variant="primary" size="sm" disabled={!publishAck} onClick={() => handleUpdatePlacementStatus(publishConfirm, "active", true)}>
                Confirm &amp; Activate
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Safe Non-Executing Preview Modal */}
      {previewPlacement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Safe Placement Preview</h3>
              <button onClick={() => setPreviewPlacement(null)} className="p-1 text-muted-foreground hover:text-foreground cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Preview only — external scripts are never executed inside the Admin panel.
            </p>
            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2 font-mono text-[11px]">
              <div><strong>Name:</strong> {previewPlacement.name}</div>
              <div><strong>ID:</strong> {previewPlacement.placementId}</div>
              <div><strong>Network:</strong> {previewPlacement.networkId}</div>
              <div><strong>Format:</strong> {previewPlacement.format}</div>
              <div><strong>Status:</strong> {previewPlacement.status}</div>
              <div><strong>Routes:</strong> {previewPlacement.targetRoutes.join(", ")}</div>
            </div>
            {previewPlacement.format === "smartlink" ? (
              <div className="rounded-xl border border-border bg-card p-3 flex items-center justify-between">
                <span><span className="text-[9px] font-bold uppercase bg-muted px-1.5 py-0.5 rounded mr-2">Sponsored Link</span>External partner offer</span>
                <span className="font-bold text-primary">Visit Partner ↗</span>
              </div>
            ) : (
              <pre className="rounded-xl border border-border bg-background p-3 font-mono text-[10px] overflow-x-auto whitespace-pre-wrap">
                {previewPlacement.scriptCode || previewPlacement.adUnitId || "(no script code set)"}
              </pre>
            )}
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setPreviewPlacement(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default AdsManagerClient;
