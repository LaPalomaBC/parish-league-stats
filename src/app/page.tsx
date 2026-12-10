'use client';

import {
  Trophy,
  Flame,
  CalendarDays,
  TrendingUp,
  BarChart3,
  Users,
  Clock,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { useLeagueData } from '@/lib/DataContext';
import { getTeam, formatDate } from '@/lib/data';
import StandingsTable from '@/components/StandingsTable';
import MatchCard from '@/components/MatchCard';
import TopScorersChart from '@/components/TopScorersChart';
import StandingsChart from '@/components/StandingsChart';
import TeamLogo from '@/components/TeamLogo';
import { SeasonHeroSubtitle, SeasonPageFooter } from '@/components/SeasonLabels';

export default function HomePage() {
  const { teams, matches, standings, isLoading, loadError, reload } = useLeagueData();

  // Computed data
  const latestMatchday = useMemo(() => {
    const played = matches.filter(m => m.isPlayed);
    return played.length > 0 ? Math.max(...played.map(m => m.matchday)) : 0;
  }, [matches]);

  const latestMatches = useMemo(() => {
    if (latestMatchday <= 0) return [];
    return matches.filter(m => m.matchday === latestMatchday);
  }, [matches, latestMatchday]);

  const totalPlayed = useMemo(() => {
    return matches.filter(m => m.isPlayed).length;
  }, [matches]);

  const leader = standings.length > 0 ? standings[0] : null;
  const leaderTeam = leader ? teams.find(t => t.id === leader.teamId) : null;

  // Upcoming matches sorted by date (across all matchdays), take first 8
  const upcomingByDate = useMemo(() => {
    return matches
      .filter(m => !m.isPlayed)
      .sort((a, b) => {
        if (!a.matchDate && !b.matchDate) return a.matchday - b.matchday;
        if (!a.matchDate) return 1;
        if (!b.matchDate) return -1;
        const dateCmp = a.matchDate.localeCompare(b.matchDate);
        if (dateCmp !== 0) return dateCmp;
        if (a.matchTime && b.matchTime) return a.matchTime.localeCompare(b.matchTime);
        if (a.matchTime) return -1;
        if (b.matchTime) return 1;
        return a.matchday - b.matchday;
      })
      .slice(0, 8);
  }, [matches]);

  // Next matchday (first unplayed matchday)
  const nextMatchday = useMemo(() => {
    const unplayedMatchdays = matches
      .filter(m => !m.isPlayed)
      .map(m => m.matchday);
    return unplayedMatchdays.length > 0 ? Math.min(...unplayedMatchdays) : 0;
  }, [matches]);

  const nextMatchdayMatches = useMemo(() => {
    if (nextMatchday <= 0) return [];
    return matches.filter(m => m.matchday === nextMatchday);
  }, [matches, nextMatchday]);

  const hasData = standings.length > 0 || latestMatches.length > 0;

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="hero animate-fade-in-up">
          <h1 className="hero-title">Parish League</h1>
          <SeasonHeroSubtitle />
        </div>
        <div className="section animate-fade-in-up delay-1" style={{ textAlign: 'center', padding: 'var(--space-12)' }}>
          <p style={{ color: 'var(--color-text-tertiary)' }}>Cargando datos...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="page-container">
        <div className="hero animate-fade-in-up">
          <h1 className="hero-title">Parish League</h1>
          <SeasonHeroSubtitle />
        </div>
        <div className="section animate-fade-in-up delay-1">
          <div className="card" style={{ textAlign: 'center', padding: 'var(--space-12) var(--space-8)' }}>
            <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-2)' }}>
              No se pudieron cargar los datos
            </h2>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', maxWidth: 400, margin: '0 auto' }}>
              Ha fallado la conexión con el servidor. Comprueba tu conexión e inténtalo de nuevo.
            </p>
            <button
              onClick={reload}
              style={{
                marginTop: 'var(--space-6)',
                padding: 'var(--space-3) var(--space-6)',
                background: 'var(--color-primary)',
                color: '#fff',
                border: 'none',
                borderRadius: 'var(--radius-lg)',
                fontWeight: 600,
                fontSize: 'var(--text-sm)',
                cursor: 'pointer',
              }}
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* Hero */}
      <div className="hero animate-fade-in-up" id="hero-section">
        <h1 className="hero-title">Parish League</h1>
        <SeasonHeroSubtitle />
      </div>

      {/* Quick Stats */}
      <div className="grid-4 section animate-fade-in-up delay-1" id="quick-stats">
        <div className="card stat-card">
          <Users size={22} style={{ color: 'var(--color-primary)', marginBottom: 'var(--space-3)' }} />
          <div className="stat-value">{teams.length}</div>
          <div className="stat-label">Equipos</div>
        </div>
        <div className="card stat-card">
          <CalendarDays size={22} style={{ color: 'var(--color-accent)', marginBottom: 'var(--space-3)' }} />
          <div className="stat-value">{latestMatchday > 0 ? `J${latestMatchday}` : '—'}</div>
          <div className="stat-label">Última Jornada</div>
        </div>
        <div className="card stat-card">
          <Flame size={22} style={{ color: '#FF3B30', marginBottom: 'var(--space-3)' }} />
          <div className="stat-value">{totalPlayed}</div>
          <div className="stat-label">Partidos Jugados</div>
        </div>
        <div className="card stat-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
            <Trophy size={22} style={{ color: '#FFD60A' }} />
            {leaderTeam && <TeamLogo team={leaderTeam} size="xs" />}
          </div>
          <div className="stat-value">{leaderTeam?.shortName ?? '—'}</div>
          <div className="stat-label">Líder</div>
        </div>
      </div>

      {hasData ? (
        <>
          {/* Main Content Grid */}
          <div className="grid-2" style={{ alignItems: 'start' }}>
            {/* Left: Standings */}
            <div className="section animate-fade-in-up delay-2">
              <div className="section-header">
                <h2 className="section-title">
                  <Trophy size={20} className="icon" />
                  Clasificación
                </h2>
                <Link
                  href="/clasificacion"
                  style={{
                    fontSize: 'var(--text-sm)',
                    color: 'var(--color-primary)',
                    fontWeight: 500,
                  }}
                >
                  Ver completa →
                </Link>
              </div>
              <StandingsTable standings={standings} compact />
            </div>

            {/* Right: Recent + Next Matchday + Upcoming */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
              {latestMatches.length > 0 && (
                <div className="section animate-fade-in-up delay-3">
                  <div className="section-header">
                    <h2 className="section-title">
                      <Flame size={20} className="icon" />
                      Jornada {latestMatchday}
                    </h2>
                    <Link
                      href="/calendario"
                      style={{
                        fontSize: 'var(--text-sm)',
                        color: 'var(--color-primary)',
                        fontWeight: 500,
                      }}
                    >
                      Ver calendario →
                    </Link>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    {latestMatches.map((match) => (
                      <MatchCard key={match.id} match={match} />
                    ))}
                  </div>
                </div>
              )}

              {nextMatchdayMatches.length > 0 && (
                <div className="section animate-fade-in-up delay-4">
                  <div className="section-header">
                    <h2 className="section-title">
                      <Clock size={20} className="icon" />
                      Siguiente Jornada — J{nextMatchday}
                    </h2>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    {nextMatchdayMatches.map((match) => (
                      <MatchCard key={match.id} match={match} />
                    ))}
                  </div>
                </div>
              )}

              {upcomingByDate.length > 0 && (
                <div className="section animate-fade-in-up delay-5">
                  <div className="section-header">
                    <h2 className="section-title">
                      <CalendarDays size={20} className="icon" />
                      Próximos Partidos
                    </h2>
                    <Link
                      href="/calendario"
                      style={{
                        fontSize: 'var(--text-sm)',
                        color: 'var(--color-primary)',
                        fontWeight: 500,
                      }}
                    >
                      Ver calendario →
                    </Link>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    {upcomingByDate.map((match) => (
                      <MatchCard key={match.id} match={match} showMatchday />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Charts */}
          <div className="grid-2 section" style={{ marginTop: 'var(--space-4)' }}>
            <div className="card animate-fade-in-up delay-4">
              <h3 className="section-title" style={{ marginBottom: 'var(--space-4)', fontSize: 'var(--text-base)' }}>
                <BarChart3 size={18} className="icon" />
                Puntos por Partido (Media)
              </h3>
              <TopScorersChart />
            </div>
            <div className="card animate-fade-in-up delay-5">
              <h3 className="section-title" style={{ marginBottom: 'var(--space-4)', fontSize: 'var(--text-base)' }}>
                <TrendingUp size={18} className="icon" />
                Evolución Clasificación
              </h3>
              <StandingsChart />
            </div>
          </div>
        </>
      ) : (
        /* Empty state — no data yet */
        <div className="section animate-fade-in-up delay-2">
          <div className="card" style={{ textAlign: 'center', padding: 'var(--space-12) var(--space-8)' }}>
            <CalendarDays size={48} style={{ color: 'var(--color-text-tertiary)', marginBottom: 'var(--space-4)' }} />
            <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-2)' }}>
              Temporada por comenzar
            </h2>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', maxWidth: 400, margin: '0 auto' }}>
              Aún no hay partidos ni clasificación. Añade el calendario y las actas de los partidos desde el panel de administración.
            </p>
            <Link
              href="/admin"
              style={{
                display: 'inline-block',
                marginTop: 'var(--space-6)',
                padding: 'var(--space-3) var(--space-6)',
                background: 'var(--color-primary)',
                color: '#fff',
                borderRadius: 'var(--radius-lg)',
                fontWeight: 600,
                fontSize: 'var(--text-sm)',
                textDecoration: 'none',
              }}
            >
              Ir a Administración →
            </Link>
          </div>
        </div>
      )}

      {/* Footer */}
      <SeasonPageFooter />
    </div>
  );
}
