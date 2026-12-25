import React, { useEffect, useMemo, useState } from 'react';
import { CuratedYouTubeMovie } from '../types';
import { CURATED_IMDB_YOUTUBE_MOVIES, fetchLiveImdbRatings } from '../lib/imdb';
import { HorizontalScroller } from './HorizontalScroller';

type ShowcaseTab = 'most-watched' | 'top-rated' | 'feature-length';

interface ImdbMoviesShowcaseProps {
  onOpenMovieRoom: (movie: CuratedYouTubeMovie) => void | Promise<void>;
  launchingMovieId?: string | null;
}

const SHOWCASE_TABS: { id: ShowcaseTab; label: string; icon: string }[] = [
  { id: 'most-watched', label: 'Bu Ay En Çok İzlenenler', icon: 'local_fire_department' },
  { id: 'top-rated', label: 'IMDb En Yüksek Puanlılar', icon: 'star' },
  { id: 'feature-length', label: 'Tam Uzunluk Filmler', icon: 'theaters' }
];

export const ImdbMoviesShowcase: React.FC<ImdbMoviesShowcaseProps> = ({
  onOpenMovieRoom,
  launchingMovieId
}) => {
  const [movies, setMovies] = useState<CuratedYouTubeMovie[]>(CURATED_IMDB_YOUTUBE_MOVIES);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('most-watched');
  const [showAllGrid, setShowAllGrid] = useState(false);

  useEffect(() => {
    let active = true;
    fetchLiveImdbRatings(CURATED_IMDB_YOUTUBE_MOVIES)
      .then((updated) => {
        if (active) {
          setMovies(updated);
        }
      })
      .catch(() => {
        // Keep built-in verified ratings
      });
    return () => {
      active = false;
    };
  }, []);

  const displayedMovies = useMemo(() => {
    const list = [...movies];
    if (activeTab === 'most-watched') {
      return list.sort((a, b) => b.monthlyViews - a.monthlyViews);
    }
    if (activeTab === 'top-rated') {
      return list.sort((a, b) =>
        b.imdbRating !== a.imdbRating
          ? b.imdbRating - a.imdbRating
          : b.monthlyViews - a.monthlyViews
      );
    }
    return list
      .filter((m) => m.isFeatureLength === true)
      .sort((a, b) =>
        b.imdbRating !== a.imdbRating
          ? b.imdbRating - a.imdbRating
          : b.monthlyViews - a.monthlyViews
      );
  }, [movies, activeTab]);

  return (
    <section className="flex flex-col gap-3 w-full">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-[#f5c518] text-[#121317] font-headline-sm text-[11px] font-extrabold tracking-tight shrink-0 shadow-[0_0_10px_rgba(245,197,24,0.35)]">
            IMDb
          </span>
          <h2 className="font-headline-sm text-base font-bold text-[#e3e2e8] truncate">
            YouTube Filmleri &amp; IMDb Seçkisi
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowAllGrid((prev) => !prev)}
          className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer border ${
            showAllGrid
              ? 'bg-[#62f9ee]/20 text-[#62f9ee] border-[#62f9ee]/45'
              : 'bg-[#292a2e] text-[#e3e2e8] border-[#343439]/70 hover:bg-[#343439] hover:text-white'
          }`}
        >
          <span className="material-symbols-outlined text-[14px]">
            {showAllGrid ? 'view_carousel' : 'grid_view'}
          </span>
          <span>{showAllGrid ? 'Şerit' : `Tümü (${displayedMovies.length})`}</span>
        </button>
      </div>

      {/* 3 Tabs */}
      <HorizontalScroller
        scrollStep={200}
        ariaLabel="Film vitrini sekmeleri"
        className="flex items-center gap-1.5 pb-0.5"
      >
        {SHOWCASE_TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                isSelected
                  ? 'bg-[#f5c518] text-[#121317] border-[#f5c518] shadow-[0_0_14px_rgba(245,197,24,0.3)]'
                  : 'bg-[#1a1b20] text-[#bacac7] border-[#343439]/60 hover:text-white hover:bg-[#292a2e]'
              }`}
            >
              <span
                className="material-symbols-outlined text-[14px]"
                style={isSelected ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                {tab.icon}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </HorizontalScroller>

      {/* Cards Strip or Full Grid */}
      {(() => {
        const movieCards = displayedMovies.map((movie, idx) => {
          const rank = idx + 1;
          const isLaunching = launchingMovieId === movie.id;

          return (
            <article
              key={movie.id}
              className={`${
                showAllGrid ? 'w-full' : 'w-[264px] shrink-0'
              } rounded-2xl bg-[#1a1b20] border border-[#343439]/50 hover:border-[#f5c518]/50 overflow-hidden flex flex-col justify-between shadow-lg transition-all group`}
            >
              <div>
                {/* Thumbnail + Overlays */}
                <div className="relative w-full aspect-video bg-[#0d0e12] overflow-hidden">
                  <img
                    src={movie.thumbnailUrl}
                    alt={`${movie.title} (${movie.year})`}
                    loading="lazy"
                    draggable={false}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1a1b20] via-[#121317]/25 to-black/35" />

                  {/* Top Row: Rank Badge + Golden IMDb Link Badge */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-md font-timecode text-[11px] font-extrabold backdrop-blur-md border ${
                        rank <= 3
                          ? 'bg-[#f5c518]/95 text-[#121317] border-[#f5c518] shadow-[0_0_10px_rgba(245,197,24,0.45)]'
                          : 'bg-[#0d0e12]/85 text-white border-white/15'
                      }`}
                    >
                      #{rank}
                    </span>

                    <a
                      href={movie.imdbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title={`IMDb'de görüntüle (${movie.imdbVotes} oy)`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#f5c518] hover:bg-[#ffd53d] text-[#121317] font-timecode text-[11px] font-extrabold shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-transform active:scale-95"
                    >
                      <span>IMDb</span>
                      <span>{movie.imdbRating.toFixed(1)}</span>
                    </a>
                  </div>

                  {/* Bottom Row: Monthly Views + Duration */}
                  <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0d0e12]/80 backdrop-blur-md text-[#62f9ee] text-[10px] font-semibold">
                      <span className="material-symbols-outlined text-[12px]">visibility</span>
                      <span>{movie.monthlyViewsLabel}</span>
                    </span>

                    <span className="px-2 py-0.5 rounded-md bg-[#0d0e12]/85 backdrop-blur-md text-[#e3e2e8] font-timecode text-[10px] font-semibold border border-white/10">
                      {movie.duration}
                    </span>
                  </div>
                </div>

                {/* Movie Info */}
                <div className="p-3 pb-2 flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-1.5">
                    <h3 className="font-headline-sm text-sm font-bold text-white leading-snug line-clamp-1">
                      {movie.title}
                    </h3>
                    {movie.isFeatureLength && (
                      <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#7701d0]/35 text-[#dcb8ff] text-[9px] font-bold uppercase tracking-wide">
                        Tam Film
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-[#bacac7] truncate">
                    {movie.director} • {movie.year} • {movie.genre}
                  </p>

                  <p className="text-[11px] text-[#859491] leading-relaxed line-clamp-2 mt-0.5">
                    {movie.description}
                  </p>
                </div>
              </div>

              {/* Action Footer */}
              <div className="px-3 pb-3 pt-1 flex items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(launchingMovieId)}
                  onClick={() => onOpenMovieRoom(movie)}
                  className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#0d0e12] font-label-md text-xs font-bold shadow-[0_0_12px_rgba(98,249,238,0.28)] hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <span
                    className="material-symbols-outlined text-[16px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    {isLaunching ? 'hourglass_top' : 'play_circle'}
                  </span>
                  <span>{isLaunching ? 'Oda Açılıyor...' : 'Oda Aç & İzle'}</span>
                </button>
              </div>
            </article>
          );
        });

        return showAllGrid ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{movieCards}</div>
        ) : (
          <HorizontalScroller
            scrollStep={276}
            ariaLabel="YouTube filmleri ve IMDb seçkisi"
            className="flex items-stretch gap-3 pb-1"
          >
            {movieCards}
          </HorizontalScroller>
        );
      })()}
    </section>
  );
};
