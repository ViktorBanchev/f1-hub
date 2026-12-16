import { useEffect, useState } from 'react';
import styles from './CountdownBar.module.css';

const SESSION_LABELS = [
    { key: 'FirstPractice', label: 'FP1' },
    { key: 'SecondPractice', label: 'FP2' },
    { key: 'ThirdPractice', label: 'FP3' },
    { key: 'SprintQualifying', label: 'SPRINT QUALI' },
    { key: 'Sprint', label: 'SPRINT' },
    { key: 'Qualifying', label: 'QUALIFYING' },
];

const FALLBACK_SESSION = {
    raceName: 'Barain Grand Prix',
    circuit: 'Sakhir International Circuit',
    sessionName: '2027 SEASON OPENER',
    timestamp: new Date('2027-03-07T04:00:00Z').getTime(),
};

function extractUpcomingSession(races) {
    const now = Date.now();
    const sessions = [];

    for (const race of races) {
        for (const { key, label } of SESSION_LABELS) {
            if (race[key]?.date) {
                const time = race[key].time || '12:00:00Z';
                sessions.push({
                    raceName: race.raceName,
                    circuit: race.Circuit?.circuitName || '',
                    sessionName: label,
                    timestamp: new Date(`${race[key].date}T${time}`).getTime(),
                });
            }
        }

        if (race.date) {
            const time = race.time || '14:00:00Z';
            sessions.push({
                raceName: race.raceName,
                circuit: race.Circuit?.circuitName || '',
                sessionName: 'GRAND PRIX',
                timestamp: new Date(`${race.date}T${time}`).getTime(),
            });
        }
    }

    sessions.sort((a, b) => a.timestamp - b.timestamp);
    return sessions.find((s) => s.timestamp > now) || null;
}


function getTimeLeft(targetTimestamp) {
    const diff = Math.max(0, targetTimestamp - Date.now());
    return {
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
    };
}

const pad = (n) => String(n).padStart(2, '0');

export default function CountdownBar() {
    const [nextSession, setNextSession] = useState(null);
    const [timeLeft, setTimeLeft] = useState(null);

    useEffect(() => {
        let cancelled = false;

        if (!cancelled) {
                setNextSession(FALLBACK_SESSION);
                setTimeLeft(getTimeLeft(FALLBACK_SESSION.timestamp));
            }

        async function loadNextSession() {
            const currentYear = new Date().getFullYear();

            for (const year of [currentYear, currentYear + 1]) {
                try {
                    const res = await fetch(`https://api.jolpi.ca/ergast/f1/${year}.json`);
                    if (!res.ok) continue;

                    const data = await res.json();
                    const races = data?.MRData?.RaceTable?.Races || [];
                    const upcoming = extractUpcomingSession(races);

                    if (upcoming && !cancelled) {
                        setNextSession(upcoming);
                        setTimeLeft(getTimeLeft(upcoming.timestamp));
                        return;
                    }
                } catch (err) {
                    console.error(`Failed to load ${year} F1 schedule:`, err);
                }
            }
        }

        loadNextSession();
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        if (!nextSession) return;

        const interval = setInterval(() => {
            setTimeLeft(getTimeLeft(nextSession.timestamp));
        }, 1000);

        return () => clearInterval(interval);
    }, [nextSession]);

    if (!nextSession || !timeLeft) return null;

    const localTime = new Date(nextSession.timestamp).toLocaleString(undefined, {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });

    return (
        <div className={styles.bar}>
            <div className={styles.container}>
                <div className={styles.info}>
                    <span className={styles.badge}>
                        <span>{nextSession.sessionName}</span>
                    </span>
                    <div className={styles.raceMeta}>
                        <strong className={styles.raceName}>{nextSession.raceName}</strong>
                        <span className={styles.separator}>•</span>
                        <span className={styles.localTime}>{localTime}</span>
                    </div>
                </div>

                <div className={styles.timer}>
                    <div className={styles.unit}>
                        <span className={styles.value}>{pad(timeLeft.days)}</span>
                        <span className={styles.label}>DAYS</span>
                    </div>
                    <span className={styles.colon}>:</span>
                    <div className={styles.unit}>
                        <span className={styles.value}>{pad(timeLeft.hours)}</span>
                        <span className={styles.label}>HRS</span>
                    </div>
                    <span className={styles.colon}>:</span>
                    <div className={styles.unit}>
                        <span className={styles.value}>{pad(timeLeft.minutes)}</span>
                        <span className={styles.label}>MIN</span>
                    </div>
                    <span className={styles.colon}>:</span>
                    <div className={styles.unit}>
                        <span className={styles.value}>{pad(timeLeft.seconds)}</span>
                        <span className={styles.label}>SEC</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
