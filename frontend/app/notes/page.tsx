"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, ApiError } from "@/lib/api";
import type { Note } from "@/types/workspace";

export default function NotesPage() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [tagsInput, setTagsInput] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    async function loadNotes() {
        try {
            const data = await apiFetch<Note[]>("/api/notes");
            setNotes(data);
            setError(null);
        } catch (err) {
            setError(
                err instanceof ApiError && err.status === 401
                    ? "Please sign in at /auth to manage your notes."
                    : "Could not load notes from backend."
            );
        }
    }

    useEffect(() => {
        loadNotes();
    }, []);

    async function handleCreate(e: React.FormEvent) {
        e.preventDefault();
        if (!title.trim() || !content.trim()) return;
        setSubmitting(true);
        try {
            const tags = tagsInput
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean);
            const created = await apiFetch<Note>("/api/notes", {
                method: "POST",
                body: JSON.stringify({
                    title: title.trim(),
                    content: content.trim(),
                    tags,
                }),
            });
            setNotes((prev) => [created, ...prev]);
            setTitle("");
            setContent("");
            setTagsInput("");
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create note.");
        } finally {
            setSubmitting(false);
        }
    }

    async function deleteNote(id: string) {
        try {
            await apiFetch<void>(`/api/notes/${id}`, { method: "DELETE" });
            setNotes((prev) => prev.filter((n) => n.id !== id));
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete note.");
        }
    }

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold">Notes</h1>
            {error && (
                <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
                    {error}
                </p>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">New Note</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleCreate} className="space-y-3">
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Note title"
                            maxLength={160}
                            required
                        />
                        <Textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Write your note..."
                            rows={4}
                            maxLength={10000}
                            required
                        />
                        <div className="flex flex-col sm:flex-row gap-3">
                            <Input
                                value={tagsInput}
                                onChange={(e) => setTagsInput(e.target.value)}
                                placeholder="Tags (comma-separated, e.g. fastapi, study)"
                            />
                            <Button type="submit" disabled={submitting}>
                                {submitting ? "Saving..." : "Save Note"}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            <div className="space-y-3">
                {notes.length === 0 ? (
                    <p className="text-sm text-slate-500">No notes yet. Create one above!</p>
                ) : (
                    notes.map((note) => (
                        <Card key={note.id}>
                            <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
                                <div>
                                    <CardTitle className="text-base">{note.title}</CardTitle>
                                    <p className="text-xs text-slate-500 mt-1">
                                        Updated {new Date(note.updated_at).toLocaleString()}
                                    </p>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => deleteNote(note.id)}>
                                    <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <p className="text-sm text-slate-700 whitespace-pre-wrap">{note.content}</p>
                                {note.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                        {note.tags.map((tag) => (
                                            <Badge key={tag} variant="secondary">
                                                {tag}
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}