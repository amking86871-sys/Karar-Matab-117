import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Play,
  Film,
  Image as ImageIcon,
  ArrowRight,
  X,
  Leaf,
  Maximize2,
} from 'lucide-react';
import { DealMediaItem } from '../data/products';

interface ParsedMediaSource {
  kind: 'direct-video' | 'youtube' | 'vimeo' | 'image';
  embedUrl: string;
}

export function isValidMediaRef(url?: string): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return /^(https?:\/\/|\/|data:|blob:)/i.test(trimmed);
}

export function parseDealMediaSource(
  mediaType: 'video' | 'image',
  rawUrl: string
): ParsedMediaSource {
  const url = (rawUrl || '').trim();
  if (mediaType === 'image') {
    return { kind: 'image', embedUrl: url };
  }

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,15})/
  );
  if (ytMatch?.[1]) {
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1`,
    };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d{5,12})/);
  if (vimeoMatch?.[1]) {
    return {
      kind: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  return { kind: 'direct-video', embedUrl: url };
}

function getYouTubeThumb(url: string): string | null {
  const ytMatch = (url || '').match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,15})/
  );
  return ytMatch?.[1] ? `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg` : null;
}

export function DealMediaShowcase({
  items,
  onOpenVideosPage,
  isStandalonePage = false,
}: {
  items: DealMediaItem[];
  onOpenVideosPage?: () => void;
  isStandalonePage?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const [filterType, setFilterType] = useState<'all' | 'video' | 'image'>('all');
  const [activeLightbox, setActiveLightbox] = useState<DealMediaItem | null>(null);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const visibleItems = useMemo(
    () =>
      (items || []).filter(
        (item) =>
          item.isVisible !== false &&
          (isValidMediaRef(item.mediaUrl) || isValidMediaRef(item.posterUrl))
      ),
    [items]
  );

  const hasVideos = visibleItems.some((item) => item.mediaType === 'video');
  const hasImages = visibleItems.some((item) => item.mediaType === 'image');

  const filteredItems = useMemo(() => {
    if (filterType === 'all') return visibleItems;
    return visibleItems.filter((item) => item.mediaType === filterType);
  }, [visibleItems, filterType]);

  const markUrlFailed = (url: string) => {
    if (!url) return;
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const resolveImageSrc = (item: DealMediaItem): string => {
    const candidates = [item.mediaUrl, item.posterUrl];
    for (const candidate of candidates) {
      if (isValidMediaRef(candidate) && !failedUrls[candidate.trim()]) {
        return candidate.trim();
      }
    }
    return '';
  };

  if (visibleItems.length === 0) {
    return null;
  }

  return (
    <section
      id="media-videos-gallery"
      className="relative overflow-hidden bg-gradient-to-b from-[#f8fbf7] via-[#ffffff] to-[#f4faf3] dark:from-[#0d1c13] dark:via-[#0b1710] dark:to-[#0d1e14] py-7 border-b border-emerald-100/80 dark:border-emerald-900/60"
    >
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10">
        {/* Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#074d1b] dark:text-[#facc15] mb-1">
              <Film className="w-3.5 h-3.5" />
              <span>Media Gallery · Videos &amp; Images</span>
            </div>
            <h2 className="font-display font-extrabold text-[19px] sm:text-[22px] text-gray-900 dark:text-white leading-tight">
              Videos &amp; Photo Showcase
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasVideos && hasImages && (
              <div className="inline-flex items-center rounded-xl bg-white dark:bg-[#13241b] border border-emerald-200 dark:border-emerald-800 p-0.5 text-[11px] font-bold">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'video', label: 'Videos' },
                    { id: 'image', label: 'Images' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterType(tab.id)}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      filterType === tab.id
                        ? 'bg-[#074d1b] text-white'
                        : 'text-gray-600 dark:text-emerald-200 hover:text-[#074d1b]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {!isStandalonePage && onOpenVideosPage && (
              <button
                type="button"
                onClick={onOpenVideosPage}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#074d1b] dark:text-[#facc15] hover:underline cursor-pointer"
              >
                <span>Open Videos Page</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Pure Video & Image Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item, idx) => {
            const effectiveVideoUrl = isValidMediaRef(item.mediaUrl)
              ? item.mediaUrl.trim()
              : isValidMediaRef(item.posterUrl)
                ? item.posterUrl.trim()
                : '';
            const parsed = parseDealMediaSource(item.mediaType, effectiveVideoUrl);
            const ytThumb = parsed.kind === 'youtube' ? getYouTubeThumb(effectiveVideoUrl) : null;
            const previewImage =
              item.mediaType === 'image'
                ? resolveImageSrc(item)
                : (isValidMediaRef(item.posterUrl) && !failedUrls[item.posterUrl.trim()]
                    ? item.posterUrl.trim()
                    : ytThumb || '');

            return (
              <motion.article
                key={item.id}
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: Math.min(idx * 0.06, 0.24) }}
                className="group rounded-2xl bg-white dark:bg-[#13241b] border border-emerald-100 dark:border-emerald-900/80 shadow-xs hover:shadow-md hover:border-[#074d1b]/50 dark:hover:border-[#facc15]/50 transition-all overflow-hidden flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => setActiveLightbox(item)}
                  aria-label={`Open ${item.mediaType}: ${item.title}`}
                  className="relative w-full aspect-video bg-gradient-to-br from-[#06381d] to-[#0a2315] overflow-hidden text-left cursor-pointer"
                >
                  {parsed.kind === 'direct-video' && effectiveVideoUrl ? (
                    <video
                      src={parsed.embedUrl}
                      poster={isValidMediaRef(item.posterUrl) ? item.posterUrl.trim() : undefined}
                      muted
                      playsInline
                      loop
                      preload="metadata"
                      onMouseEnter={(e) => {
                        e.currentTarget.play().catch(() => {});
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.pause();
                      }}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-104"
                    />
                  ) : previewImage ? (
                    <img
                      src={previewImage}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={() => markUrlFailed(previewImage)}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-emerald-200/80 gap-1.5">
                      {item.mediaType === 'video' ? (
                        <Film className="w-8 h-8" />
                      ) : (
                        <Leaf className="w-8 h-8" />
                      )}
                      <span className="text-[11px] font-bold">
                        {item.mediaType === 'video' ? 'Video' : 'Image'}
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />

                  <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-0.5 border border-white/15">
                    {item.mediaType === 'video' ? (
                      <>
                        <Film className="w-2.5 h-2.5 text-[#facc15]" />
                        <span>Video</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-2.5 h-2.5 text-emerald-300" />
                        <span>Image</span>
                      </>
                    )}
                  </span>

                  {item.mediaType === 'video' ? (
                    <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="w-12 h-12 rounded-full bg-white/90 dark:bg-[#074d1b]/95 text-[#054223] dark:text-[#facc15] flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </span>
                    </span>
                  ) : (
                    <span className="absolute bottom-2.5 right-2.5 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  )}

                  <div className="absolute bottom-2.5 left-3 right-10 text-white pointer-events-none">
                    <h3 className="font-display font-bold text-sm leading-snug line-clamp-1">
                      {item.title}
                    </h3>
                  </div>
                </button>

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                  {item.subtitle && (
                    <p className="text-[11.5px] text-gray-600 dark:text-emerald-200/80 line-clamp-2 leading-relaxed">
                      {item.subtitle}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveLightbox(item)}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#074d1b] hover:bg-[#053b14] text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {item.mediaType === 'video' ? (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>Watch Video</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-3 h-3" />
                        <span>View Image</span>
                      </>
                    )}
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Pure Media Lightbox Modal */}
      <AnimatePresence>
        {activeLightbox && (() => {
          const effectiveVideoUrl = isValidMediaRef(activeLightbox.mediaUrl)
            ? activeLightbox.mediaUrl.trim()
            : isValidMediaRef(activeLightbox.posterUrl)
              ? activeLightbox.posterUrl.trim()
              : '';
          const parsed = parseDealMediaSource(activeLightbox.mediaType, effectiveVideoUrl);
          const resolvedImage =
            activeLightbox.mediaType === 'image' ? resolveImageSrc(activeLightbox) : '';

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveLightbox(null)}
              className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={prefersReduced ? false : { scale: 0.94, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.96, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#102017] border border-emerald-800/40 overflow-hidden shadow-2xl"
              >
                <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#054223] text-white">
                  <div className="min-w-0 flex items-center gap-2">
                    {activeLightbox.mediaType === 'video' ? (
                      <Film className="w-4 h-4 text-[#facc15] shrink-0" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-emerald-300 shrink-0" />
                    )}
                    <h3 className="font-display font-bold text-sm sm:text-base truncate">
                      {activeLightbox.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveLightbox(null)}
                    aria-label="Close media preview"
                    className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="bg-[#09150f] w-full flex items-center justify-center min-h-[240px] max-h-[75vh] overflow-hidden">
                  {parsed.kind === 'direct-video' && effectiveVideoUrl ? (
                    <video
                      src={parsed.embedUrl}
                      poster={
                        isValidMediaRef(activeLightbox.posterUrl)
                          ? activeLightbox.posterUrl.trim()
                          : undefined
                      }
                      controls
                      autoPlay
                      playsInline
                      className="w-full max-h-[72vh] object-contain"
                    />
                  ) : parsed.kind === 'youtube' || parsed.kind === 'vimeo' ? (
                    <div className="w-full aspect-video">
                      <iframe
                        src={parsed.embedUrl}
                        title={activeLightbox.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    </div>
                  ) : resolvedImage ? (
                    <img
                      src={resolvedImage}
                      alt={activeLightbox.title}
                      referrerPolicy="no-referrer"
                      onError={() => markUrlFailed(resolvedImage)}
                      className="max-h-[72vh] w-auto max-w-full object-contain"
                    />
                  ) : (
                    <div className="py-16 px-6 flex flex-col items-center justify-center text-emerald-200/80 gap-2 text-center">
                      <ImageIcon className="w-10 h-10 opacity-70" />
                      <p className="text-xs font-bold">
                        Media could not be loaded. Please check the uploaded file or link in Admin.
                      </p>
                    </div>
                  )}
                </div>

                {activeLightbox.subtitle && (
                  <div className="p-4 bg-white dark:bg-[#102017]">
                    <p className="text-xs text-gray-600 dark:text-emerald-200/80">
                      {activeLightbox.subtitle}
                    </p>
                  </div>
                )}
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </section>
  );
}
