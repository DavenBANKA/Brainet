import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Mail, Lock, AlertCircle } from 'lucide-react';
import NeuronBackground from '../components/NeuronBackground';
import './Auth.css';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await axios.post('/admin/login', { email, password });
            localStorage.setItem('admin_token', res.data.token);
            localStorage.setItem('admin', JSON.stringify(res.data.admin));
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.error || 'Identifiants invalides');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page elite-bg-pure">
            <NeuronBackground opacity={0.15} />
            <div className="auth-container">
                <div className="auth-box-elite">
                    <div className="auth-logo-center">
                        <img
                            src={`${import.meta.env.BASE_URL}logo.png`}
                            alt=""
                            decoding="async"
                        />
                    </div>

                    <div className="auth-content">
                        <h1>Console Elite</h1>

                        {error && (
                            <div className="alert-error">
                                <AlertCircle size={16} />
                                <span>{error}</span>
                            </div>
                        )}

                        <form onSubmit={handleLogin} className="form">
                            <div className="form-field">
                                <label htmlFor="email">Identifiant Réseau</label>
                                <input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="admin@brainet.hq"
                                    required
                                    autoComplete="email"
                                />
                            </div>

                            <div className="form-field">
                                <label htmlFor="password">Clé de Sécurité</label>
                                <input
                                    id="password"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••••••"
                                    required
                                    autoComplete="current-password"
                                />
                            </div>

                            <button type="submit" className="btn-submit" disabled={loading}>
                                {loading ? 'Accès en cours...' : 'Entrer dans la Console'}
                            </button>
                        </form>

                        <div className="auth-footer-elite">
                            <span>Souveraineté Éducative Totale</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
