import React, { useState, useEffect } from 'react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    AreaChart,
    Area
} from 'recharts';
import axios from 'axios';
import {
    Activity,
    Users,
    Building2,
    BookOpen,
    Zap,
    Share2,
    Eye,
    Heart,
    MessageCircle,
    ArrowUpRight,
    ArrowDownRight,
    TrendingUp
} from 'lucide-react';

/** Tooltip personnalisé Recharts — déclaré au niveau module (pas recréé à chaque rendu). */
const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div style={{
                background: 'rgba(255, 255, 255, 0.95)',
                border: '1px solid rgba(0, 0, 0, 0.1)',
                padding: '12px',
                borderRadius: '12px',
                backdropFilter: 'blur(10px)',
                color: '#1e293b',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)'
            }}>
                <p style={{ margin: '0 0 8px 0', borderBottom: '1px solid rgba(0,0,0,0.05)', paddingBottom: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>{label}</p>
                {payload.map((entry, index) => (
                    <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '4px 0' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: entry.color }}></div>
                        <span style={{ fontSize: '0.9rem' }}>{entry.name}:</span>
                        <span style={{ fontWeight: 'bold', marginLeft: 'auto' }}>{entry.value.toLocaleString()}</span>
                    </div>
                ))}
            </div>
        );
    }
    return null;
};

const RealTimeFlux = () => {
    const [data, setData] = useState([]);
    const [totals, setTotals] = useState({
        students: 0,
        organizations: 0,
        active_enrollments: 0,
        premium_users: 0,
        posts: 0,
        likes: 0,
        comments: 0,
        views: 0
    });
    const [, setError] = useState(null);

    const metricsConfig = [
        { key: 'students', label: 'Utilisateurs', color: '#2563eb', icon: Users },
        { key: 'organizations', label: 'Entreprises', color: '#059669', icon: Building2 },
        { key: 'active_enrollments', label: 'Cours Actifs', color: '#d97706', icon: BookOpen },
        { key: 'premium_users', label: 'Premium', color: '#7c3aed', icon: Zap },
        { key: 'posts', label: 'Posts', color: '#db2777', icon: Share2 },
        { key: 'views', label: 'Vues', color: '#4f46e5', icon: Eye },
        { key: 'likes', label: 'Likes', color: '#dc2626', icon: Heart },
        { key: 'comments', label: 'Commentaires', color: '#0891b2', icon: MessageCircle },
    ];

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await axios.get('/flux/realtime-metrics');
                const newMetrics = res.data.metrics;
                const timestamp = new Date(res.data.timestamp).toLocaleTimeString();

                setTotals(newMetrics);
                setData(prevData => {
                    const newData = [...prevData, { time: timestamp, ...newMetrics }];
                    if (newData.length > 20) return newData.slice(1);
                    return newData;
                });
                setError(null);
            } catch (err) {
                console.error('Error fetching real-time data:', err);
                setError('Erreur de connexion au flux temps réel');
            }
        };
        fetchData();
        const interval = setInterval(fetchData, 3000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div style={{
            position: 'absolute',
            top: '60px',
            left: 0,
            right: 0,
            bottom: 0,
            background: '#ffffff',
            color: '#0f172a',
            fontFamily: 'Inter, system-ui, sans-serif',
            zIndex: 100,
            overflowX: 'hidden',
            padding: '3rem 3rem'
        }}>
            {/* Header section */}
            <header style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '3rem',


            }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                        <div style={{ position: 'relative' }}>
                            <h1 style={{
                                fontSize: '3.5rem',
                                margin: 0,
                                letterSpacing: '-0.07em',
                                fontWeight: '950',
                                color: '#0f172a',
                                lineHeight: '1'
                            }}>
                                Brainet
                            </h1>
                            <span style={{
                                position: 'absolute',
                                left: '100%',
                                bottom: '8px',
                                marginLeft: '12px',
                                color: '#2563eb',
                                fontWeight: '300',
                                letterSpacing: '0.4em',
                                fontSize: '2rem',
                                opacity: 0.8
                            }}>
                                FLUX
                            </span>
                        </div>

                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: 'rgba(239, 68, 68, 1)',
                            color: '#ffffff',
                            padding: '6px 14px',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: '900',
                            letterSpacing: '0.15em',
                            boxShadow: '0 8px 20px rgba(239, 68, 68, 0.3)',
                            marginLeft: '140px', // Offset for the absolute FLUX
                            marginTop: '25px'
                        }}>
                            <div className="pulse-dot" style={{
                                width: '8px',
                                height: '8px',
                                background: '#ffffff',
                                borderRadius: '50%',
                            }}></div>
                            DIRECT LIVE
                        </div>
                    </div>
                    <p style={{
                        opacity: 1,
                        marginTop: '24px',
                        fontWeight: '700',
                        color: '#94a3b8',
                        fontSize: '0.9rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        letterSpacing: '0.02em',
                        textTransform: 'uppercase'
                    }}>
                        <div style={{ width: '24px', height: '2px', background: '#2563eb' }}></div>
                        Global Network Intelligence • Terminal v4.0.2
                    </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                    <p style={{ fontSize: '0.75rem', opacity: 0.4, marginBottom: '4px', fontWeight: '700', letterSpacing: '0.1em' }}>SYNCHRONISÉ À</p>
                    <p style={{ fontSize: '1.4rem', fontWeight: '800', fontFamily: 'monospace', color: '#0f172a' }}>{data.length > 0 ? data[data.length - 1].time : '--:--:--'}</p>
                </div>
            </header>

            {/* Quick Stats Grid - Flat white design */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1.5rem',
                marginBottom: '3rem'
            }}>
                {metricsConfig.map((metric) => (
                    <div key={metric.key} style={{
                        padding: '1.5rem',
                        borderRadius: '20px',
                        background: '#f8fafc',
                        border: '1px solid #f1f5f9',
                        transition: 'transform 0.2s ease'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                            <div style={{ color: metric.color, background: `${metric.color}11`, padding: '8px', borderRadius: '10px' }}>
                                <metric.icon size={20} />
                            </div>
                            <span style={{ fontSize: '0.9rem', fontWeight: '700', color: '#64748b' }}>{metric.label}</span>
                        </div>
                        <div style={{ fontSize: '2.2rem', fontWeight: '900', color: '#0f172a', letterSpacing: '-0.02em' }}>
                            {totals[metric.key].toLocaleString()}
                        </div>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.8rem',
                            marginTop: '12px',
                            color: '#10b981',
                            fontWeight: '600'
                        }}>
                            <ArrowUpRight size={16} />
                            <span>+{((totals[metric.key] % 50) / 100).toFixed(2)}% sec</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Main Graph Card - No border/shadow, very clean */}
            <div style={{
                height: '600px',
                position: 'relative',
                marginBottom: '4rem'
            }}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '2rem'
                }}>
                    <h2 style={{ fontSize: '1.4rem', margin: 0, fontWeight: '800', color: '#0f172a' }}>Visualisation de Données Temps Réel</h2>
                    <div style={{ display: 'flex', gap: '1.5rem' }}>
                        {metricsConfig.slice(0, 3).map(m => (
                            <div key={m.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: '600', color: '#64748b' }}>
                                <div style={{ width: '10px', height: '10px', background: m.color, borderRadius: '50%' }}></div>
                                {m.label}
                            </div>
                        ))}
                    </div>
                </div>

                <ResponsiveContainer width="100%" height="90%">
                    <AreaChart data={data}>
                        <defs>
                            {metricsConfig.map(m => (
                                <linearGradient key={`grad-${m.key}`} id={`color${m.key}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={m.color} stopOpacity={0.2} />
                                    <stop offset="95%" stopColor={m.color} stopOpacity={0} />
                                </linearGradient>
                            ))}
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis
                            dataKey="time"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: '500' }}
                            interval="preserveStartEnd"
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: '500' }}
                            width={45}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend
                            verticalAlign="top"
                            align="right"
                            iconType="circle"
                            wrapperStyle={{ paddingBottom: '30px', fontWeight: '600', fontSize: '12px' }}
                        />
                        {metricsConfig.map((metric, idx) => (
                            <Area
                                key={metric.key}
                                type="monotone"
                                dataKey={metric.key}
                                name={metric.label}
                                stroke={metric.color}
                                strokeWidth={4}
                                fillOpacity={1}
                                fill={`url(#color${metric.key})`}
                                animationDuration={800}
                                hide={idx > 3}
                            />
                        ))}
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            <style>{`
                .pulse-dot {
                    animation: pulse 1.5s infinite;
                }
                @keyframes pulse {
                    0% { transform: scale(0.9); opacity: 1; }
                    50% { transform: scale(1.2); opacity: 0.7; }
                    100% { transform: scale(0.9); opacity: 1; }
                }
            `}</style>
        </div>
    );
};

export default RealTimeFlux;
