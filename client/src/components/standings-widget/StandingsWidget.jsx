import { useEffect, useState } from 'react';
import styles from './StandingsWidget.module.css';

const TEAM_COLORS = {
    red_bull: '#3671C6',
    ferrari: '#E80020',
    mercedes: '#27F4D2',
    mclaren: '#FF8000',
    aston_martin: '#229971',
    alpine: '#FF87BC',
    williams: '#64C4FF',
    rb: '#6692FF',
    sauber: '#52E252',
    audi: '#E10600',
    haas: '#B6BABD',
    cadillac: '#D4AF37',
};

const getTeamColor = (constructorId) => TEAM_COLORS[constructorId] || '#6b7280';

export default function StandingsWidget() {
    const [activeTab, setActiveTab] = useState('drivers');
    const [drivers, setDrivers] = useState([]);
    const [constructors, setConstructors] = useState([]);
    const [season, setSeason] = useState('');
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        let cancelled = false;

        async function loadStandings() {
            try {
                const [driversRes, constructorsRes] = await Promise.all([
                    fetch('https://api.jolpi.ca/ergast/f1/current/driverStandings.json'),
                    fetch('https://api.jolpi.ca/ergast/f1/current/constructorStandings.json'),
                ]);

                const [driversData, constructorsData] = await Promise.all([
                    driversRes.json(),
                    constructorsRes.json(),
                ]);

                if (cancelled) return;

                const driverList = driversData?.MRData?.StandingsTable?.StandingsLists?.[0];
                const constructorList = constructorsData?.MRData?.StandingsTable?.StandingsLists?.[0];

                setSeason(driverList?.season || constructorList?.season || '');
                setDrivers(driverList?.DriverStandings || []);
                setConstructors(constructorList?.ConstructorStandings || []);
            } catch (err) {
                console.error('Failed to load F1 standings:', err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        loadStandings();
        return () => { cancelled = true; };
    }, []);

    const list = activeTab === 'drivers' ? drivers : constructors;
    const visibleItems = expanded ? list : list.slice(0, 10);

    return (
        <aside className={styles.widget}>
            <div className={styles.header}>
                <h3 className={styles.title}>
                    {season ? `${season} STANDINGS` : 'STANDINGS'}
                </h3>
                <div className={styles.tabs}>
                    <button
                        type="button"
                        className={`${styles.tab} ${activeTab === 'drivers' ? styles.active : ''}`}
                        onClick={() => { setActiveTab('drivers'); setExpanded(false); }}
                    >
                        DRIVERS
                    </button>
                    <button
                        type="button"
                        className={`${styles.tab} ${activeTab === 'constructors' ? styles.active : ''}`}
                        onClick={() => { setActiveTab('constructors'); setExpanded(false); }}
                    >
                        TEAMS
                    </button>
                </div>
            </div>

            {loading ? (
                <div className={styles.stateText}>Loading telemetry...</div>
            ) : list.length === 0 ? (
                <div className={styles.stateText}>No standings data available.</div>
            ) : (
                <>
                    <ul className={styles.list}>
                        {visibleItems.map((item) => {
                            const isDriver = activeTab === 'drivers';
                            const constructorId = isDriver
                                ? item.Constructors?.[0]?.constructorId
                                : item.Constructor?.constructorId;

                            const name = isDriver
                                ? `${item.Driver.givenName[0]}. ${item.Driver.familyName}`
                                : item.Constructor.name;

                            const sub = isDriver
                                ? item.Constructors?.[0]?.name
                                : `${item.wins} ${Number(item.wins) === 1 ? 'win' : 'wins'}`;

                            return (
                                <li key={item.position} className={styles.row}>
                                    <span className={styles.pos}>{item.position}</span>
                                    <span
                                        className={styles.colorBar}
                                        style={{ backgroundColor: getTeamColor(constructorId) }}
                                    />
                                    <div className={styles.nameBlock}>
                                        <span className={styles.name}>{name}</span>
                                        <span className={styles.sub}>{sub}</span>
                                    </div>
                                    <span className={styles.points}>
                                        {item.points} <small>PTS</small>
                                    </span>
                                </li>
                            );
                        })}
                    </ul>

                    {list.length > 10 && (
                        <button
                            type="button"
                            className={styles.toggleBtn}
                            onClick={() => setExpanded((prev) => !prev)}
                        >
                            {expanded ? 'SHOW TOP 10' : `SHOW ALL (${list.length})`}
                        </button>
                    )}
                </>
            )}
        </aside>
    );
}
