'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Trophy, Target, Crosshair, Hand, Award, Shield,
  Zap, TrendingUp, Clock, AlertTriangle, Sparkles, ChevronDown, ChevronUp,
} from 'lucide-react';
import { useLeagueData } from '@/lib/DataContext';
import TeamLogo from '@/components/TeamLogo';
import { filterMatchIds, type StatsFilters } from '@/components/StatsFilterBar';
import { calcGameScore } from '@/lib/advancedStats';
import type { Match, PlayerStats, Team } from '@/lib/types';

interface RecordEntry {
  key: string;
  playerId: string;
  playerName: string;
  teamId: string;
  matchId: string;
  matchday: number;
  matchType: Match['matchType'];
  isHome: boolean;
  opponentShortName: string;
  value: number;
  detail?: string;
  tieBreakPts: number;
  tieBreakEff: number;
}

interface RecordStatDef {
  key: string;
  title: string;
  unit: string;
  icon: React.ReactNode;
  getValue: (ps: PlayerStats) => number;
  getDetail?: (ps: PlayerStats) => string;
  decimals?: number;
  showSign?: boolean;
  isNegative?: boolean;
  minVal?: number;
}

const SCORING_RECORDS: RecordStatDef[] = [
  {
    key: 'points',
    title: 'Puntos',
    unit: 'PTS',
    icon: <Target size={18} />,
    getValue: ps => ps.points,
    minVal: 1,
  },
  {
    key: 'fgMade',
    title: 'Tiros de campo anotados',
    unit: 'TC',
    icon: <Crosshair size={18} />,
    getValue: ps => ps.twoMade + ps.threeMade,
    getDetail: ps => `${ps.twoMade + ps.threeMade}/${ps.twoAttempted + ps.threeAttempted}`,
    minVal: 1,
  },
  {
    key: 'twoMade',
    title: 'Tiros de 2 anotados',
    unit: 'T2',
    icon: <Crosshair size={18} />,
    getValue: ps => ps.twoMade,
    getDetail: ps => `${ps.twoMade}/${ps.twoAttempted}`,
    minVal: 1,
  },
  {
    key: 'threeMade',
    title: 'Triples anotados',
    unit: 'T3',
    icon: <Crosshair size={18} />,
    getValue: ps => ps.threeMade,
    getDetail: ps => `${ps.threeMade}/${ps.threeAttempted}`,
    minVal: 1,
  },
  {
    key: 'ftMade',
    title: 'Tiros libres anotados',
    unit: 'TL',
    icon: <Crosshair size={18} />,
    getValue: ps => ps.ftMade,
    getDetail: ps => `${ps.ftMade}/${ps.ftAttempted}`,
    minVal: 1,
  },
  {
    key: 'fgAttempted',
    title: 'Tiros de campo intentados',
    unit: 'TCI',
    icon: <Target size={18} />,
    getValue: ps => ps.twoAttempted + ps.threeAttempted,
    getDetail: ps => `${ps.twoMade + ps.threeMade}/${ps.twoAttempted + ps.threeAttempted}`,
    minVal: 1,
  },
];

const PLAY_DEFENSE_RECORDS: RecordStatDef[] = [
  {
    key: 'rebounds',
    title: 'Rebotes totales',
    unit: 'REB',
    icon: <Hand size={18} />,
    getValue: ps => ps.offRebounds + ps.defRebounds,
    getDetail: ps => `${ps.offRebounds}O+${ps.defRebounds}D`,
    minVal: 1,
  },
  {
    key: 'offRebounds',
    title: 'Rebotes ofensivos',
    unit: 'RO',
    icon: <Hand size={18} />,
    getValue: ps => ps.offRebounds,
    minVal: 1,
  },
  {
    key: 'defRebounds',
    title: 'Rebotes defensivos',
    unit: 'RD',
    icon: <Hand size={18} />,
    getValue: ps => ps.defRebounds,
    minVal: 1,
  },
  {
    key: 'assists',
    title: 'Asistencias',
    unit: 'AST',
    icon: <Award size={18} />,
    getValue: ps => ps.assists,
    minVal: 1,
  },
  {
    key: 'recoveries',
    title: 'Recuperaciones',
    unit: 'REC',
    icon: <Shield size={18} />,
    getValue: ps => ps.recoveries,
    minVal: 1,
  },
  {
    key: 'blocks',
    title: 'Tapones',
    unit: 'TAP',
    icon: <Shield size={18} />,
    getValue: ps => ps.blocks,
    minVal: 1,
  },
];

const IMPACT_RECORDS: RecordStatDef[] = [
  {
    key: 'efficiency',
    title: 'Valoración FBM',
    unit: 'VAL',
    icon: <Zap size={18} />,
    getValue: ps => ps.efficiency,
    minVal: 1,
  },
  {
    key: 'gameScore',
    title: 'Game Score',
    unit: 'GmSc',
    icon: <Sparkles size={18} />,
    decimals: 1,
    getValue: ps => calcGameScore(
      ps.points,
      ps.twoMade + ps.threeMade,
      ps.twoAttempted + ps.threeAttempted,
      ps.ftMade,
      ps.ftAttempted,
      ps.offRebounds,
      ps.defRebounds,
      ps.recoveries,
      ps.assists,
      ps.blocks,
      ps.fouls,
      ps.turnovers,
    ),
    minVal: 0.1,
  },
  {
    key: 'plusMinus',
    title: 'Más / Menos (+/-)',
    unit: '+/-',
    icon: <TrendingUp size={18} />,
    showSign: true,
    getValue: ps => ps.plusMinus,
    minVal: 1,
  },
  {
    key: 'foulsReceived',
    title: 'Faltas recibidas',
    unit: 'FR',
    icon: <Zap size={18} />,
    getValue: ps => ps.foulsReceived,
    minVal: 1,
  },
  {
    key: 'minutes',
    title: 'Minutos jugados',
    unit: 'MIN',
    icon: <Clock size={18} />,
    getValue: ps => ps.minutes,
    minVal: 1,
  },
  {
    key: 'turnovers',
    title: 'Pérdidas de balón',
    unit: 'PER',
    icon: <AlertTriangle size={18} />,
    isNegative: true,
    getValue: ps => ps.turnovers,
    minVal: 1,
  },
];

function formatMatchTag(matchday: number, matchType: Match['matchType']): string {
  if (matchType === 'copa') return `Copa J${matchday}`;
  if (matchType === 'playoff') return `PO J${matchday}`;
  return `J${matchday}`;
}

function formatStatValue(value: number, def: Pick<RecordStatDef, 'decimals' | 'showSign'>): string {
  const decimals = def.decimals ?? 0;
  const formatted = decimals > 0 ? value.toFixed(decimals) : Math.round(value).toString();
  if (def.showSign && value > 0) return `+${formatted}`;
  return formatted;
}

export default function MaximosTab({ filters }: { filters: StatsFilters }) {
  const { teams, players, matches, playerStats } = useLeagueData();

  const validMatchIds = useMemo(
    () => filterMatchIds(matches, { ...filters, teamIds: [] }),
    [matches, filters],
  );

  const recordsByKey = useMemo(() => {
    const playerById = new Map(players.map(p => [p.id, p]));
    const matchById = new Map(matches.map(m => [m.id, m]));
    const teamById = new Map(teams.map(t => [t.id, t]));

    const filteredStats = playerStats.filter(ps => {
      if (!validMatchIds.has(ps.matchId)) return false;
      if (filters.teamIds.length > 0 && !filters.teamIds.includes(ps.teamId)) return false;
      return true;
    });

    const allDefs = [...SCORING_RECORDS, ...PLAY_DEFENSE_RECORDS, ...IMPACT_RECORDS];
    const result: Record<string, RecordEntry[]> = {};

    for (const def of allDefs) {
      const entries: RecordEntry[] = [];
      for (const ps of filteredStats) {
        const value = def.getValue(ps);
        if (def.minVal !== undefined && value < def.minVal) continue;

        const player = playerById.get(ps.playerId);
        const match = matchById.get(ps.matchId);
        if (!player || !match) continue;

        const isHome = match.homeTeamId === ps.teamId;
        const oppTeamId = isHome ? match.awayTeamId : match.homeTeamId;
        const oppTeam = teamById.get(oppTeamId);

        entries.push({
          key: `${ps.playerId}-${ps.matchId}`,
          playerId: ps.playerId,
          playerName: player.name,
          teamId: ps.teamId,
          matchId: ps.matchId,
          matchday: match.matchday,
          matchType: match.matchType,
          isHome,
          opponentShortName: oppTeam?.shortName ?? '???',
          value,
          detail: def.getDetail ? def.getDetail(ps) : undefined,
          tieBreakPts: ps.points,
          tieBreakEff: ps.efficiency,
        });
      }

      entries.sort((a, b) => {
        if (b.value !== a.value) return b.value - a.value;
        if (b.tieBreakEff !== a.tieBreakEff) return b.tieBreakEff - a.tieBreakEff;
        if (b.tieBreakPts !== a.tieBreakPts) return b.tieBreakPts - a.tieBreakPts;
        return a.matchday - b.matchday;
      });

      result[def.key] = entries;
    }

    return result;
  }, [players, matches, teams, playerStats, validMatchIds, filters.teamIds]);

  const hasAnyData = useMemo(
    () => Object.values(recordsByKey).some(list => list.length > 0),
    [recordsByKey],
  );

  if (!hasAnyData) {
    return (
      <div className="card animate-fade-in-up" style={{
        padding: 'var(--space-10)', textAlign: 'center', color: 'var(--color-text-tertiary)',
      }}>
        <Trophy size={40} style={{ opacity: 0.25, marginBottom: 'var(--space-3)' }} />
        <p style={{ fontWeight: 600 }}>No hay récords de partido para los filtros seleccionados</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in-up">
      {/* Headline Single-Game Records */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 'var(--space-4)',
        marginBottom: 'var(--space-6)',
      }}>
        <RecordHighlightCard
          label="Récord de Puntos"
          entries={recordsByKey.points || []}
          teams={teams}
          unit="PTS"
          icon={<Target size={18} />}
          color="var(--color-primary)"
        />
        <RecordHighlightCard
          label="Récord de Rebotes"
          entries={recordsByKey.rebounds || []}
          teams={teams}
          unit="REB"
          icon={<Hand size={18} />}
          color="var(--color-success)"
        />
        <RecordHighlightCard
          label="Récord de Asistencias"
          entries={recordsByKey.assists || []}
          teams={teams}
          unit="AST"
          icon={<Award size={18} />}
          color="#AF52DE"
        />
        <RecordHighlightCard
          label="Récord de Valoración"
          entries={recordsByKey.efficiency || []}
          teams={teams}
          unit="VAL"
          icon={<Zap size={18} />}
          color="var(--color-accent)"
        />
      </div>

      {/* Section 1: Scoring & Shooting */}
      <SectionHeader icon={<Target size={20} />} title="Máximos de Anotación y Tiros" color="var(--color-primary)" />
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: 'var(--space-4)', marginBottom: 'var(--space-6)',
      }}>
        {SCORING_RECORDS.map(def => (
          <RecordCard key={def.key} def={def} items={recordsByKey[def.key] || []} teams={teams} />
        ))}
      </div>

      {/* Section 2: Rebounding, Playmaking & Defense */}
      <SectionHeader icon={<Hand size={20} />} title="Rebotes, Dirección y Defensa" color="var(--color-success)" />
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: 'var(--space-4)', marginBottom: 'var(--space-6)',
      }}>
        {PLAY_DEFENSE_RECORDS.map(def => (
          <RecordCard key={def.key} def={def} items={recordsByKey[def.key] || []} teams={teams} />
        ))}
      </div>

      {/* Section 3: Impact & Other */}
      <SectionHeader icon={<Zap size={20} />} title="Impacto y Otros Registros" color="var(--color-accent)" />
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: 'var(--space-4)',
      }}>
        {IMPACT_RECORDS.map(def => (
          <RecordCard key={def.key} def={def} items={recordsByKey[def.key] || []} teams={teams} />
        ))}
      </div>
    </div>
  );
}

// ============================================
// UI SUBCOMPONENTS
// ============================================

function SectionHeader({ icon, title, color }: { icon: React.ReactNode; title: string; color: string }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
      marginBottom: 'var(--space-4)', paddingBottom: 'var(--space-2)',
      borderBottom: `2px solid ${color}20`,
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: 'var(--radius-lg)',
        background: `${color}12`, display: 'flex', alignItems: 'center',
        justifyContent: 'center', color,
      }}>
        {icon}
      </div>
      <h2 style={{
        fontFamily: 'var(--font-display)', fontWeight: 800,
        fontSize: 'var(--text-lg)', letterSpacing: '-0.02em',
      }}>
        {title}
      </h2>
    </div>
  );
}

function RecordHighlightCard({ label, entries, teams, unit, icon, color }: {
  label: string;
  entries: RecordEntry[];
  teams: Team[];
  unit: string;
  icon: React.ReactNode;
  color: string;
}) {
  const top = entries[0];
  if (!top) return null;

  const tiedCount = entries.filter(e => e.value === top.value).length;
  const team = teams.find(t => t.id === top.teamId);

  return (
    <div className="card" style={{ padding: 'var(--space-5)', position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 3,
        background: team ? `linear-gradient(90deg, ${team.primaryColor}, ${team.secondaryColor})` : color,
      }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
        <span style={{ color }}>{icon}</span>
        <span style={{
          fontSize: 'var(--text-xs)', fontWeight: 600, textTransform: 'uppercase',
          letterSpacing: '0.08em', color: 'var(--color-text-tertiary)',
        }}>{label}</span>
        {tiedCount > 1 && (
          <span style={{
            marginLeft: 'auto', fontSize: '10px', fontWeight: 700,
            padding: '1px 6px', borderRadius: 'var(--radius-full)',
            background: 'rgba(255,149,0,0.1)', color: 'var(--color-accent)',
          }}>
            Empate ×{tiedCount}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        {team && <TeamLogo team={team} size="md" />}
        <div style={{ minWidth: 0, flex: 1 }}>
          <Link
            href={`/jugadores/${top.playerId}`}
            style={{
              fontWeight: 700, fontSize: 'var(--text-sm)', color: 'inherit',
              textDecoration: 'none', display: 'block',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}
          >
            {top.playerName}
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>
            <span>{team?.shortName}</span>
            <span>·</span>
            <Link
              href={`/partidos/${top.matchId}`}
              style={{ color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 600 }}
            >
              {top.isHome ? 'vs' : '@'} {top.opponentShortName} ({formatMatchTag(top.matchday, top.matchType)})
            </Link>
          </div>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)',
            fontWeight: 900, color, letterSpacing: '-0.02em', marginTop: 2,
          }}>
            {Math.round(top.value)} <span style={{ fontSize: 'var(--text-xs)', fontWeight: 500, color: 'var(--color-text-tertiary)' }}>{unit}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function RecordCard({ def, items, teams }: {
  def: RecordStatDef;
  items: RecordEntry[];
  teams: Team[];
}) {
  const [expanded, setExpanded] = useState(false);

  // Ensure all players tied for #1 are always visible even when collapsed
  const topVal = items[0]?.value;
  const tiedFirstCount = topVal !== undefined ? items.filter(x => x.value === topVal).length : 0;
  const collapsedLimit = Math.min(Math.max(5, tiedFirstCount), 10);
  const limit = expanded ? 10 : collapsedLimit;
  const visible = items.slice(0, limit);
  const maxVal = Math.max(...visible.map(x => Math.abs(x.value)), 1);

  // Competition ranking (1, 1, 3...) without mutating variables during render
  const rankedItems = visible.map(item => ({
    ...item,
    rank: visible.findIndex(x => x.value === item.value) + 1,
  }));

  const accentColor = def.isNegative ? 'var(--color-danger)' : 'var(--color-primary)';

  return (
    <div className="card" style={{ padding: 'var(--space-5)' }}>
      <h3 style={{
        display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
        fontWeight: 700, fontSize: 'var(--text-sm)', marginBottom: 'var(--space-4)',
        textTransform: 'uppercase', letterSpacing: '0.04em',
      }}>
        <span style={{ color: accentColor }}>{def.icon}</span>
        {def.title}
        <span style={{
          marginLeft: 'auto', fontSize: '10px', fontWeight: 700,
          background: def.isNegative ? 'var(--color-danger-bg)' : 'var(--color-primary-bg)',
          color: accentColor,
          padding: '2px 8px', borderRadius: 'var(--radius-full)',
        }}>
          RÉCORD · {def.unit}
        </span>
      </h3>

      {rankedItems.length === 0 ? (
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)', textAlign: 'center', padding: 'var(--space-4)' }}>
          Sin registros
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          {rankedItems.map((item) => {
            const team = teams.find(t => t.id === item.teamId);
            const isFirst = item.rank === 1;
            const barWidth = maxVal > 0 ? (Math.abs(item.value) / maxVal) * 100 : 0;

            return (
              <div key={item.key} style={{
                display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: 'var(--radius-lg)',
                background: isFirst && team ? `${team.primaryColor}08` : 'transparent',
              }}>
                <span style={{
                  width: 22, fontSize: 'var(--text-xs)', fontWeight: 700, textAlign: 'center',
                  color: isFirst ? 'var(--color-accent)' : 'var(--color-text-tertiary)',
                  flexShrink: 0,
                }}>
                  {item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : item.rank === 3 ? '🥉' : `${item.rank}`}
                </span>
                {team && <TeamLogo team={team} size="sm" />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Link
                    href={`/jugadores/${item.playerId}`}
                    style={{
                      fontWeight: 600, fontSize: 'var(--text-sm)', color: 'inherit',
                      textDecoration: 'none', display: 'block',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}
                  >
                    {item.playerName}
                  </Link>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 4,
                    fontSize: '11px', color: 'var(--color-text-tertiary)',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    <span>{team?.shortName}</span>
                    <span>·</span>
                    <Link
                      href={`/partidos/${item.matchId}`}
                      style={{
                        color: 'var(--color-primary)', textDecoration: 'none', fontWeight: 500,
                      }}
                      title="Ver acta del partido"
                    >
                      {item.isHome ? 'vs' : '@'} {item.opponentShortName} · {formatMatchTag(item.matchday, item.matchType)}
                    </Link>
                  </div>
                  <div style={{
                    height: 3, borderRadius: 2, background: 'var(--color-border-light)',
                    marginTop: 'var(--space-1)', overflow: 'hidden',
                  }}>
                    <div style={{
                      height: '100%', width: `${barWidth}%`,
                      background: isFirst && team ? team.primaryColor : 'var(--color-text-tertiary)',
                      borderRadius: 2, opacity: isFirst ? 1 : 0.4,
                      transition: 'width 0.6s ease',
                    }} />
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{
                    fontFamily: 'var(--font-display)', fontWeight: 800,
                    fontSize: 'var(--text-base)',
                    color: isFirst ? accentColor : 'var(--color-text-primary)',
                    lineHeight: 1.1,
                  }}>
                    {formatStatValue(item.value, def)}
                  </div>
                  {item.detail && (
                    <div style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', fontWeight: 500 }}>
                      {item.detail}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {items.length > collapsedLimit && (
        <button
          type="button"
          onClick={() => setExpanded(prev => !prev)}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
            width: '100%', marginTop: 'var(--space-3)', padding: '6px 0',
            background: 'transparent', border: 'none', cursor: 'pointer',
            fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-primary)',
            fontFamily: 'var(--font-body)',
          }}
        >
          {expanded ? (
            <>Mostrar menos <ChevronUp size={14} /></>
          ) : (
            <>Ver Top {Math.min(items.length, 10)} <ChevronDown size={14} /></>
          )}
        </button>
      )}
    </div>
  );
}
