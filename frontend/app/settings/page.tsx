"use client";

import { useEffect, useState } from "react";
import { FileUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch, ApiError } from "@/lib/api";
import type { TaskPriority, UploadedDocument, WorkspacePreferences } from "@/types/workspace";

const DEFAULT_PREFS: WorkspacePreferences = {
    theme: "light",
    compact_mode: false,
    default_task_priority: "medium",
    daily_digest_enabled: true,
};

export default function SettingsPage() {
    const [prefs, setPrefs] = useState<WorkspacePreferences>(DEFAULT_PREFS);
    const [loading, setLoading] = useState(true);
    const [documents, setDocuments] = useState<UploadedDocument[]>([]);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [uploadingDoc, setUploadingDoc] = useState(false);
    const [savingPrefs, setSavingPrefs] = useState(false);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        Promise.all([
            apiFetch<WorkspacePreferences>("/api/preferences"),
            apiFetch<UploadedDocument[]>("/api/documents"),
        ])
            .then(([prefData, docData]) => {
                setPrefs(prefData);
                setDocuments(docData);
                setError(null);
            })
            .catch((err) => {
                setError(
                    err instanceof ApiError && err.status === 401
                        ? "Please sign in at /auth to manage settings."
                        : "Could not load settings from backend."
                );
            })
            .finally(() => setLoading(false));
    }, []);

    async function handleSavePreferences(e: React.FormEvent) {
        e.preventDefault();
        setSavingPrefs(true);
        setStatusMessage(null);
        try {
            const updated = await apiFetch<WorkspacePreferences>("/api/preferences", {
                method: "PATCH",
                body: JSON.stringify(prefs),
            });
            setPrefs(updated);
            setError(null);
            setStatusMessage("Preferences saved.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save preferences.");
        } finally {
            setSavingPrefs(false);
        }
    }
    async function handleUploadDocument(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedFile) return;
        setUploadingDoc(true);
        setStatusMessage(null);
        try {
            const formData = new FormData();
            formData.append("file", selectedFile);
            const uploaded = await apiFetch<UploadedDocument>("/api/documents/upload", {
                method: "POST",
                body: formData,
            });
            setDocuments((prev) => [uploaded, ...prev]);
            setSelectedFile(null);
            setError(null);
            setStatusMessage(`Uploaded "${uploaded.filename}".`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to upload document.");
        } finally {
            setUploadingDoc(false);
        }
    }

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold">Settings</h1>

            {error && (
                <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
                    {error}
                </p>
            )}
            {statusMessage && (
                <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-lg border border-emerald-200">
                    {statusMessage}
                </p>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Workspace Preferences</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <p className="text-sm text-slate-500">Loading preferences...</p>
                    ) : (
                        <form onSubmit={handleSavePreferences} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-medium text-slate-600 block mb-1">
                                        Theme
                                    </label>
                                    <select
                                        value={prefs.theme}
                                        onChange={(e) =>
                                            setPrefs((p) => ({
                                                ...p,
                                                theme: e.target.value as WorkspacePreferences["theme"],
                                            }))
                                        }
                                        className="h-9 w-full rounded-md border px-3 text-sm bg-white"
                                    >
                                        <option value="light">Light</option>
                                        <option value="dark">Dark</option>
                                        <option value="system">System</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-medium text-slate-600 block mb-1">
                                        Default Task Priority
                                    </label>
                                    <select
                                        value={prefs.default_task_priority}
                                        onChange={(e) =>
                                            setPrefs((p) => ({
                                                ...p,
                                                default_task_priority: e.target.value as TaskPriority,
                                            }))
                                        }
                                        className="h-9 w-full rounded-md border px-3 text-sm bg-white"
                                    >
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={prefs.compact_mode}
                                        onChange={(e) =>
                                            setPrefs((p) => ({ ...p, compact_mode: e.target.checked }))
                                        }
                                        className="h-4 w-4"
                                    />
                                    Compact mode
                                </label>

                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={prefs.daily_digest_enabled}
                                        onChange={(e) =>
                                            setPrefs((p) => ({
                                                ...p,
                                                daily_digest_enabled: e.target.checked,
                                            }))
                                        }
                                        className="h-4 w-4"
                                    />
                                    Enable daily digest
                                </label>
                            </div>

                            <Button type="submit" disabled={savingPrefs}>
                                {savingPrefs ? "Saving..." : "Save Preferences"}
                            </Button>
                        </form>
                    )}
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Knowledge Base Documents</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <form onSubmit={handleUploadDocument} className="flex flex-col sm:flex-row gap-3">
                        <Input
                            type="file"
                            accept=".pdf,.txt,.md"
                            onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                        />
                        <Button type="submit" disabled={!selectedFile || uploadingDoc}>
                            <FileUp className="h-4 w-4 mr-1" />
                            {uploadingDoc ? "Uploading..." : "Upload"}
                        </Button>
                    </form>

                    {documents.length === 0 ? (
                        <p className="text-sm text-slate-500">
                            No documents uploaded yet. Upload a PDF, TXT, or Markdown file (max 5 MB).
                        </p>
                    ) : (
                        <ul className="space-y-2">
                            {documents.map((doc) => (
                                <li
                                    key={doc.id}
                                    className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                                >
                                    <div className="min-w-0">
                                        <p className="font-medium truncate">{doc.filename}</p>
                                        <p className="text-xs text-slate-500">
                                            {(doc.size_bytes / 1024).toFixed(1)} KB ·{" "}
                                            {new Date(doc.created_at).toLocaleString()}
                                        </p>
                                    </div>
                                    <Badge variant="secondary">{doc.status}</Badge>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}