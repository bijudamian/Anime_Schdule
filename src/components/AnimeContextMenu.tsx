"use client";

import { useState, useEffect, useRef } from "react";
import { Download, Play, Loader2 } from "lucide-react";

// ─────────────────────────────────────────────────────────
// AnimeContextMenu — appears on right-click on any anime tile
//
// Options:
//   • Download Current Episode  (only if aired)
//   • Download All Previous Episodes
// ─────────────────────────────────────────────────────────

interface AnimeContextMenuProps {
    x: number;
    y: number;
    anime: {
        id: string;
        title: string;
        romaji: string | null;
        english: string | null;
        episodeNumber: number | null;
        releaseType: "SUB" | "DUB" | "RAW";
        airTime: string; // ISO datetime
    };
    onClose: () => void;
}

type ActiveAction = "current" | "all" | null;

export default function AnimeContextMenu({ x, y, anime, onClose }: AnimeContextMenuProps) {
    const menuRef = useRef<HTMLDivElement>(null);
    const [activeAction, setActiveAction] = useState<ActiveAction>(null);
    const [status, setStatus] = useState<string | null>(null);

    const hasAired = new Date(anime.airTime).getTime() <= Date.now();
    const hasEpisode = anime.episodeNumber != null && anime.episodeNumber >= 1;
    const canDownloadCurrent = hasAired && hasEpisode;
    const totalPrev = (anime.episodeNumber ?? 1) - 1;

    // Close on click outside
    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose();
            }
        }
        function handleEsc(e: KeyboardEvent) {
            if (e.key === "Escape") onClose();
        }
        document.addEventListener("mousedown", handleClick);
        document.addEventListener("keydown", handleEsc);
        return () => {
            document.removeEventListener("mousedown", handleClick);
            document.removeEventListener("keydown", handleEsc);
        };
    }, [onClose]);

    // Reposition if menu overflows viewport
    const [pos, setPos] = useState({ x, y });
    useEffect(() => {
        if (!menuRef.current) return;
        const rect = menuRef.current.getBoundingClientRect();
        const newX = x + rect.width > window.innerWidth ? window.innerWidth - rect.width - 8 : x;
        const newY = y + rect.height > window.innerHeight ? window.innerHeight - rect.height - 8 : y;
        setPos({ x: newX, y: newY });
    }, [x, y]);

    // ── Download a .torrent blob and trigger browser save ──
    const triggerDownload = (blob: Blob, fileName: string) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // ── Download Current Episode ──
    const handleDownloadCurrent = async () => {
        if (activeAction) return;
        if (!canDownloadCurrent) return;

        setActiveAction("current");
        setStatus(`Finding Ep ${anime.episodeNumber}...`);

        try {
            const res = await fetch("/api/watchlist-download", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    items: [{
                        query: anime.title,
                        expectedEpisode: anime.episodeNumber,
                        originalTitle: anime.title,
                        releaseType: anime.releaseType,
                        romajiTitle: anime.romaji,
                    }],
                }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({ error: "Not found" }));
                setStatus(data.error || "Not found");
                setTimeout(onClose, 2000);
                return;
            }

            const blob = await res.blob();
            const cleanTitle = anime.title.replace(/[\/\\?%*:|"<>]/g, "-").trim();
            triggerDownload(blob, `${cleanTitle} - Ep ${anime.episodeNumber}.zip`);

            setStatus("Download started!");
            setTimeout(onClose, 1000);
        } catch (err) {
            console.error("Download current episode failed:", err);
            setStatus("Network error");
            setTimeout(onClose, 2000);
        } finally {
            setActiveAction(null);
        }
    };

    // ── Download All Previous Episodes ──
    const handleDownloadAll = async () => {
        if (activeAction) return;
        if (totalPrev < 1) return;

        setActiveAction("all");
        setStatus(`Fetching ${totalPrev} episode${totalPrev > 1 ? "s" : ""}...`);

        try {
            const res = await fetch("/api/download-all-episodes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: anime.title,
                    romaji: anime.romaji,
                    english: anime.english,
                    totalEpisodes: totalPrev,
                    releaseType: anime.releaseType,
                }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({ error: "Download failed" }));
                setStatus(data.error || "Download failed");
                setTimeout(onClose, 2000);
                return;
            }

            const blob = await res.blob();
            const cleanTitle = anime.title.replace(/[\/\\?%*:|"<>]/g, "-").trim();
            triggerDownload(blob, `${cleanTitle} - All Episodes.zip`);

            setStatus("Download complete!");
            setTimeout(onClose, 1000);
        } catch (err) {
            console.error("Download all episodes failed:", err);
            setStatus("Network error");
            setTimeout(onClose, 2000);
        } finally {
            setActiveAction(null);
        }
    };

    return (
        <div
            ref={menuRef}
            className="fixed z-[9999] min-w-[260px] rounded-md border border-gray-600 shadow-2xl overflow-hidden"
            style={{
                left: pos.x,
                top: pos.y,
                backgroundColor: "#1e1e1e",
            }}
        >
            {/* Header */}
            <div className="px-3 py-2 border-b border-gray-700">
                <p className="text-[11px] text-gray-400 truncate max-w-[230px]">{anime.title}</p>
                {anime.episodeNumber != null && (
                    <p className="text-[10px] text-gray-500 mt-0.5">
                        Ep {anime.episodeNumber} · {hasAired ? "Aired" : "Not yet aired"} · {anime.releaseType}
                    </p>
                )}
            </div>

            {/* Menu Items */}
            <div className="py-1">
                {/* Download Current Episode */}
                <button
                    onClick={handleDownloadCurrent}
                    disabled={!canDownloadCurrent || activeAction !== null}
                    className={`
                        w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left transition-colors
                        ${!canDownloadCurrent || activeAction !== null
                            ? "text-gray-500 cursor-not-allowed"
                            : "text-gray-200 hover:bg-white/10 cursor-pointer"
                        }
                    `}
                >
                    {activeAction === "current" ? (
                        <Loader2 className="h-4 w-4 animate-spin text-brand-blue flex-shrink-0" />
                    ) : (
                        <Play className="h-4 w-4 flex-shrink-0" />
                    )}
                    <span>
                        {activeAction === "current" && status
                            ? status
                            : !hasEpisode
                                ? "No episode info"
                                : !hasAired
                                    ? `Ep ${anime.episodeNumber} not aired yet`
                                    : `Download Current Ep (${anime.episodeNumber})`
                        }
                    </span>
                </button>

                {/* Divider */}
                <div className="border-t border-gray-700/50 my-0.5" />

                {/* Download All Previous Episodes */}
                <button
                    onClick={handleDownloadAll}
                    disabled={totalPrev < 1 || activeAction !== null}
                    className={`
                        w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left transition-colors
                        ${totalPrev < 1 || activeAction !== null
                            ? "text-gray-500 cursor-not-allowed"
                            : "text-gray-200 hover:bg-white/10 cursor-pointer"
                        }
                    `}
                >
                    {activeAction === "all" ? (
                        <Loader2 className="h-4 w-4 animate-spin text-brand-blue flex-shrink-0" />
                    ) : (
                        <Download className="h-4 w-4 flex-shrink-0" />
                    )}
                    <span>
                        {activeAction === "all" && status
                            ? status
                            : totalPrev < 1
                                ? "No previous episodes"
                                : `Download All Prev Episodes (${totalPrev})`
                        }
                    </span>
                </button>
            </div>
        </div>
    );
}
