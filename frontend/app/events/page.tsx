"use client";

import { useEffect, useState } from "react";
import { CalendarClock, MapPin, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, ApiError } from "@/lib/api";
import type { CalendarEvent } from "@/types/workspace";

export default function EventsPage() {
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [title, setTitle] = useState("");
    const [startsAt, setStartsAt] = useState("");
    const [endsAt, setEndsAt] = useState("");
    const [location, setLocation] = useState("");
    const [description, setDescription] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    async function loadEvents() {
        try {
            const data = await apiFetch<CalendarEvent[]>("/api/events");
            setEvents(data);
            setError(null);
        } catch (err) {
            setError(
                err instanceof ApiError && err.status === 401
                    ? "Please sign in at /auth to manage your events."
                    : "Could not load events from backend."
            );
        }
    }

    useEffect(() => {
        loadEvents();
    }, []);

    async function handleCreate(e: React.FormEvent) {
        e.preventDefault();
        if (!title.trim() || !startsAt) return;
        setSubmitting(true);
        try {
            const created = await apiFetch<CalendarEvent>("/api/events", {
                method: "POST",
                body: JSON.stringify({
                    title: title.trim(),
                    starts_at: new Date(startsAt).toISOString(),
                    ends_at: endsAt ? new Date(endsAt).toISOString() : null,
                    location: location.trim() || null,
                    description: description.trim() || null,
                }),
            });
            setEvents((prev) =>
                [...prev, created].sort(
                    (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
                )
            );
            setTitle("");
            setStartsAt("");
            setEndsAt("");
            setLocation("");
            setDescription("");
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to create event.");
        } finally {
            setSubmitting(false);
        }
    }

    async function deleteEvent(id: string) {
        try {
            await apiFetch<void>(`/api/events/${id}`, { method: "DELETE" });
            setEvents((prev) => prev.filter((ev) => ev.id !== id));
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to delete event.");
        }
    }

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold">Calendar Events</h1>
            {error && (
                <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
                    {error}
                </p>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Add an Event</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleCreate} className="space-y-3">
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Event title (e.g. FastAPI Workshop Demo)"
                            maxLength={160}
                            required
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs font-medium text-slate-600 block mb-1">
                                    Starts at *
                                </label>
                                <Input
                                    type="datetime-local"
                                    value={startsAt}
                                    onChange={(e) => setStartsAt(e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-slate-600 block mb-1">
                                    Ends at (optional)
                                </label>
                                <Input
                                    type="datetime-local"
                                    value={endsAt}
                                    onChange={(e) => setEndsAt(e.target.value)}
                                />
                            </div>
                        </div>
                        <Input
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            placeholder="Location (optional, e.g. Seminar Hall B)"
                            maxLength={160}
                        />
                        <Textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Description (optional)"
                            rows={2}
                            maxLength={1000}
                        />
                        <Button type="submit" disabled={submitting}>
                            {submitting ? "Saving..." : "Add Event"}
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <div className="space-y-3">
                {events.length === 0 ? (
                    <p className="text-sm text-slate-500">No events scheduled yet.</p>
                ) : (
                    events.map((ev) => (
                        <Card key={ev.id}>
                            <CardContent className="p-4 flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                    <p className="font-medium">{ev.title}</p>
                                    <p className="text-xs text-slate-600 flex items-center gap-1.5">
                                        <CalendarClock className="h-3.5 w-3.5 text-emerald-600" />
                                        {new Date(ev.starts_at).toLocaleString(undefined, {
                                            dateStyle: "medium",
                                            timeStyle: "short",
                                        })}
                                        {ev.ends_at &&
                                            ` – ${new Date(ev.ends_at).toLocaleTimeString(undefined, {
                                                timeStyle: "short",
                                            })}`}
                                    </p>
                                    {ev.location && (
                                        <p className="text-xs text-slate-600 flex items-center gap-1.5">
                                            <MapPin className="h-3.5 w-3.5 text-slate-500" />
                                            {ev.location}
                                        </p>
                                    )}
                                    {ev.description && (
                                        <p className="text-sm text-slate-700 pt-1">{ev.description}</p>
                                    )}
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => deleteEvent(ev.id)}>
                                    <Trash2 className="h-4 w-4 text-red-500" />
                                </Button>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}