"use client";

import { useState, useCallback } from "react";
import Image from "next/image";
import { Bookmark, X, Eye } from "lucide-react";
import { useWatchlistStore } from "@/store/useWatchlistStore";
import Countdown from "./Countdown";
import AnimeContextMenu from "./AnimeContextMenu";
import type { AnimeCardData } from "@/types/types";

// ─────────────────────────────────────────────────────────
// AnimeCard — individual anime entry in a timetable column
//
// Behavior depends on viewMode:
//   "all"       → Click tile toggles watchlist bookmark
//   "watchlist" → Click tile toggles "actually watching",
//                 hover bookmark button unbookmarks
//   "watching"  → Click tile removes from actually watching
//
// Right-click → Custom context menu with "Download All Prev Episodes"
// ─────────────────────────────────────────────────────────

type ViewMode = "all" | "watchlist" | "watching";

interface AnimeCardProps {
    anime: AnimeCardData;
    /** When true, show a live countdown timer next to the air time */
    showCountdown?: boolean;
    /** Controls click behavior based on which tab we're on */
    viewMode?: ViewMode;
    /** User's preferred release type for this show */
    preferredRelease?: "SUB" | "DUB";
    /** Switch this show between SUB and DUB in the watchlist */
    onToggleRelease?: (id: string, releaseType: "SUB" | "DUB") => void;
}

/** Base URL for AnimeSchedule CDN images */
const CDN_BASE = "https://img.animeschedule.net/production/assets/public/img/";

export default function AnimeCard({ anime, showCountdown = false, viewMode = "all", preferredRelease, onToggleRelease }: AnimeCardProps) {
    const { isWatching, toggleAnime, toggleHidden, isActuallyWatching, toggleActuallyWatching } = useWatchlistStore();
    const watched = isWatching(anime.id);
    const actuallyWatching = isActuallyWatching(anime.id);

    // Context menu state
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

    const imageUrl = anime.imageUrl
        ? `${CDN_BASE}${anime.imageUrl}`
        : "/placeholder.png";

    // Tile click behavior based on viewMode
    const handleTileClick = () => {
        if (viewMode === "all") {
            toggleAnime(anime.id);
        } else if (viewMode === "watchlist") {
            toggleActuallyWatching(anime.id);
        } else if (viewMode === "watching") {
            toggleActuallyWatching(anime.id);
        }
    };

    // Right-click → show context menu
    const handleContextMenu = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setContextMenu({ x: e.clientX, y: e.clientY });
    }, []);

    return (
        <>
            <div
                className="group relative w-full overflow-hidden rounded-sm cursor-pointer"
                style={{ aspectRatio: "3/4" }}
                onClick={handleTileClick}
                onContextMenu={handleContextMenu}
            >
                {/* ── Background Cover Image ── */}
                <Image
                    src={imageUrl}
                    alt={anime.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 50vw, 14vw"
                    unoptimized
                />

                {/* ── Top Info Bar ── */}
                <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-2 py-1 text-xs font-medium text-white pointer-events-none"
                    style={{ backgroundColor: "rgba(0, 0, 0, 0.75)" }}>
                    {/* Episode number */}
                    <span className="whitespace-nowrap">
                        {anime.episodeNumber != null ? `Ep ${anime.episodeNumber}` : "—"}
                    </span>

                    {/* Air time in local timezone + optional countdown */}
                    <span className="font-bold text-center flex flex-col items-center leading-tight">
                        <span>{anime.localTime}</span>
                        {showCountdown && (
                            <Countdown airTime={anime.airTime} />
                        )}
                    </span>

                    {/* Release type badge — in the watchlist, click to toggle SUB/DUB */}
                    {viewMode !== "all" && anime.hasDubVariant && onToggleRelease ? (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                const nextPreferred = (preferredRelease ?? "SUB") === "SUB" ? "DUB" : "SUB";
                                onToggleRelease(anime.id, nextPreferred);
                            }}
                            title={`Switch to ${anime.releaseType === "SUB" ? "DUB" : "SUB"} release`}
                            className="relative z-40 pointer-events-auto rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase cursor-pointer transition-transform duration-150 hover:scale-110 ring-1 ring-white/40"
                            style={{
                                backgroundColor:
                                    anime.releaseType === "SUB"
                                        ? "rgba(58, 117, 196, 0.8)"
                                        : anime.releaseType === "DUB"
                                            ? "rgba(76, 175, 80, 0.8)"
                                            : "rgba(100, 100, 100, 0.8)",
                            }}
                        >
                            {anime.releaseType}
                        </button>
                    ) : (
                        <span className="rounded px-1 py-0.5 text-[10px] font-semibold uppercase"
                            style={{
                                backgroundColor:
                                    anime.releaseType === "SUB"
                                        ? "rgba(58, 117, 196, 0.6)"
                                        : anime.releaseType === "DUB"
                                            ? "rgba(76, 175, 80, 0.6)"
                                            : "rgba(100, 100, 100, 0.6)",
                            }}>
                            {anime.releaseType}
                        </span>
                    )}
                </div>

                {/* ── Delayed / Hiatus Status Bar ── */}
                {(anime.isDelayed || anime.isHiatus) && (
                    <div className="absolute top-[26px] left-0 right-0 z-10 py-0.5 text-center text-[10px] font-bold"
                        style={{ backgroundColor: "#f0c040", color: "#222" }}>
                        {anime.isHiatus ? "HIATUS" : "DELAYED"}
                    </div>
                )}

                {/* ── Bottom Gradient + Title ── */}
                <div className="absolute bottom-0 left-0 right-0 z-10 px-2 pb-2 pt-8"
                    style={{
                        background: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.5) 50%, transparent 100%)",
                    }}>
                    <p className="line-clamp-2 text-[11px] font-medium leading-tight text-white drop-shadow-md">
                        {anime.title}
                    </p>
                </div>

                {/* ── Hover Overlay ── */}
                <div
                    className="absolute inset-0 z-20 flex items-center justify-center gap-4 bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                >
                    {viewMode === "all" && (
                        <>
                            {/* Bookmark button */}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    toggleAnime(anime.id);
                                }}
                                className="flex items-center justify-center rounded-full bg-black/30 p-2 transition-transform duration-150 hover:scale-110 hover:bg-black/50"
                                title={watched ? "Remove from watchlist" : "Add to watchlist"}
                            >
                                <Bookmark
                                    className={`h-7 w-7 ${watched
                                        ? "fill-brand-blue text-brand-blue"
                                        : "fill-none text-white"
                                        }`}
                                />
                            </button>

                            {/* Hide button */}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    toggleHidden(anime.id);
                                }}
                                className="flex items-center justify-center rounded-full bg-black/30 p-2 transition-transform duration-150 hover:scale-110 hover:bg-red-900/50"
                                title="Hide from dashboard"
                            >
                                <X className="h-7 w-7 text-red-400" />
                            </button>
                        </>
                    )}

                    {viewMode === "watchlist" && (
                        <>
                            {/* Unbookmark button (removes from watchlist) */}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (actuallyWatching) toggleActuallyWatching(anime.id);
                                    toggleAnime(anime.id);
                                }}
                                className="flex items-center justify-center rounded-full bg-black/30 p-2 transition-transform duration-150 hover:scale-110 hover:bg-black/50"
                                title="Remove from watchlist"
                            >
                                <Bookmark className="h-7 w-7 fill-brand-blue text-brand-blue" />
                            </button>

                            {/* Actually Watching toggle */}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    toggleActuallyWatching(anime.id);
                                }}
                                className="flex items-center justify-center rounded-full bg-black/30 p-2 transition-transform duration-150 hover:scale-110 hover:bg-black/50"
                                title={actuallyWatching ? "Remove from Actually Watching" : "Add to Actually Watching"}
                            >
                                <Eye
                                    className={`h-7 w-7 ${actuallyWatching
                                        ? "text-emerald-400"
                                        : "text-white"
                                        }`}
                                />
                            </button>
                        </>
                    )}

                    {viewMode === "watching" && (
                        <>
                            {/* Remove from actually watching */}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    toggleActuallyWatching(anime.id);
                                }}
                                className="flex items-center justify-center rounded-full bg-black/30 p-2 transition-transform duration-150 hover:scale-110 hover:bg-black/50"
                                title="Remove from Actually Watching"
                            >
                                <Eye className="h-7 w-7 text-emerald-400" />
                            </button>
                        </>
                    )}
                </div>

                {/* ── Persistent bookmark indicator (when in watchlist) ── */}
                {watched && viewMode === "all" && (
                    <div className="absolute top-[26px] right-1 z-20 pointer-events-none">
                        <Bookmark className="h-4 w-4 fill-brand-blue text-brand-blue drop-shadow" />
                    </div>
                )}

                {/* ── Persistent "actually watching" indicator (in watchlist view) ── */}
                {actuallyWatching && viewMode === "watchlist" && (
                    <div className="absolute top-[26px] right-1 z-20 pointer-events-none">
                        <Eye className="h-4 w-4 text-emerald-400 drop-shadow" />
                    </div>
                )}

                {/* ── DUB availability hint (watchlist view) ── */}
                {viewMode !== "all" && anime.hasDubVariant && onToggleRelease && (
                    <div className="absolute bottom-9 right-1.5 z-20 pointer-events-none rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300">
                        ⇄ {anime.releaseType === "SUB" ? "DUB" : "SUB"}
                    </div>
                )}
            </div>

            {/* ── Context Menu (rendered outside the card via portal-like fixed positioning) ── */}
            {contextMenu && (
                <AnimeContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    anime={{
                        id: anime.id,
                        title: anime.title,
                        romaji: anime.romaji,
                        english: anime.english,
                        episodeNumber: anime.episodeNumber,
                        releaseType: anime.releaseType,
                        airTime: anime.airTime,
                    }}
                    onClose={() => setContextMenu(null)}
                />
            )}
        </>
    );
}
