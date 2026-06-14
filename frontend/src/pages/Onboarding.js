import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import {
  User, Calendar, Users, CheckCircle, XCircle, ChevronRight,
  Shield, AtSign, Sparkles, ArrowRight, ArrowLeft
} from 'lucide-react';
import './Onboarding.css';

const Onboarding = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [animating, setAnimating] = useState(false);

  // Step 1 - Profile Info
  const [firstName, setFirstName] = useState(user?.firstName || user?.first_name || '');
  const [lastName, setLastName] = useState(user?.lastName || user?.last_name || '');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [step1Error, setStep1Error] = useState('');

  // Step 3 - Pseudo
  const [pseudo, setPseudo] = useState('');
  const [pseudoStatus, setPseudoStatus] = useState(null);
  const [pseudoMessage, setPseudoMessage] = useState('');
  const debounceRef = useRef(null);

  // Generate a suggested pseudo from name
  useEffect(() => {
    if (step === 3 && !pseudo && firstName) {
      const fn = (firstName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const ln = (lastName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const num = Math.floor(100 + Math.random() * 900);
      setPseudo(`${fn}.${ln}${num}`);
    }
  }, [step, firstName, lastName, pseudo]);

  // Debounced username check
  const checkUsername = useCallback((value) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = value.trim().toLowerCase();
    if (!trimmed || trimmed.length < 3) {
      setPseudoStatus('invalid');
      setPseudoMessage('Minimum 3 caractères');
      return;
    }
    if (!/^[a-zA-Z0-9._]+$/.test(trimmed)) {
      setPseudoStatus('invalid');
      setPseudoMessage('Lettres, chiffres, points et underscores uniquement');
      return;
    }
    setPseudoStatus('checking');
    setPseudoMessage('Vérification...');
    debounceRef.current = setTimeout(async () => {
      try {
        const { data } = await axios.get(`/students/check-username/${encodeURIComponent(trimmed)}`);
        if (data.available) {
          setPseudoStatus('available');
          setPseudoMessage('Pseudo confirmé');
        } else {
          setPseudoStatus('taken');
          setPseudoMessage(data.reason || 'Ce pseudo existe déjà');
        }
      } catch {
        setPseudoStatus('invalid');
        setPseudoMessage('Erreur de vérification');
      }
    }, 600);
  }, []);

  const handlePseudoChange = (e) => {
    const val = e.target.value.replace(/\s/g, '');
    setPseudo(val);
    setPseudoStatus(null);
    setPseudoMessage('');
    checkUsername(val);
  };

  // Step navigation
  const goToStep = (next) => {
    setAnimating(true);
    setTimeout(() => {
      setStep(next);
      setAnimating(false);
    }, 300);
  };

  // Step 1 validation
  const handleStep1 = () => {
    setStep1Error('');
    if (!firstName.trim()) return setStep1Error('Le prénom est requis');
    if (!lastName.trim()) return setStep1Error('Le nom est requis');
    if (!dateOfBirth) return setStep1Error('La date de naissance est requise');
    if (!gender) return setStep1Error('Le genre est requis');
    goToStep(2);
  };

  // Step 3 validation
  const handleStep3 = () => {
    if (pseudoStatus !== 'available') return;
    goToStep(4);
  };

  // Step 4 - Save everything and redirect to dashboard
  useEffect(() => {
    if (step !== 4) return;
    let cancelled = false;

    const save = async () => {
      try {
        const { data } = await axios.put(`/students/${user.uid}/onboarding`, {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          dateOfBirth,
          gender,
          username: pseudo ? pseudo.trim().toLowerCase() : undefined
        });
        if (!cancelled) {
          updateUser({
            ...user,
            ...data,
            firstName: data.firstName,
            lastName: data.lastName,
            username: data.username,
            onboarding_completed: true,
            settings: data.settings
          });
        }
      } catch (err) {
        console.error('Onboarding save error:', err);
        // Mark onboarding as completed anyway so user doesn't get stuck
        if (!cancelled) {
          updateUser({
            ...user,
            onboarding_completed: true
          });
        }
      }

      // Redirect to dashboard after 3 seconds
      if (!cancelled) {
        setTimeout(() => {
          navigate('/dashboard', { replace: true });
        }, 3000);
      }
    };
    save();

    return () => {
      cancelled = true;
    };
  }, [step]);

  return (
    <div className="onboard">
      <div className="onboard__clouds" />
      <div className="onboard__glow" />

      <div className={`onboard__step ${animating ? 'onboard__step--exit' : 'onboard__step--enter'}`}>
        {/* ─── Back button ─── */}
        {step === 1 && (
          <button className="onboard__back" onClick={async () => {
            try {
              await logout();
            } catch (err) {
              console.error('Logout error during onboarding exit:', err);
            }
            navigate('/', { replace: true });
          }}>
            <ArrowLeft size={18} />
          </button>
        )}
        {step > 1 && step < 4 && (
          <button className="onboard__back" onClick={() => goToStep(step - 1)}>
            <ArrowLeft size={18} />
          </button>
        )}

        {/* ─── Step 1 : Profil ─── */}
        {step === 1 && (
          <div className="onboard__content">
            <div className="onboard__badge">
              <User size={16} />
              <span>ÉTAPE 1/4</span>
            </div>
            <h1 className="onboard__title">Créez votre profil</h1>
            <p className="onboard__desc">Complétez vos informations pour commencer l'aventure</p>

            {step1Error && <div className="onboard__error">{step1Error}</div>}

            <div className="onboard__fields">
              <div className="onboard__row">
                <div className="onboard__field">
                  <label>Prénom</label>
                  <input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="Votre prénom" />
                </div>
                <div className="onboard__field">
                  <label>Nom</label>
                  <input type="text" value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Votre nom" />
                </div>
              </div>
              <div className="onboard__field">
                <label><Calendar size={13} /> Date de naissance</label>
                <input type="date" value={dateOfBirth} onChange={e => setDateOfBirth(e.target.value)} max={new Date().toISOString().split('T')[0]} />
              </div>
              <div className="onboard__field">
                <label><Users size={13} /> Genre</label>
                <select value={gender} onChange={e => setGender(e.target.value)}>
                  <option value="">Sélectionner...</option>
                  <option value="homme">Homme</option>
                  <option value="femme">Femme</option>
                  <option value="non-binaire">Non-binaire</option>
                  <option value="autre">Autre</option>
                </select>
              </div>
            </div>

            <button className="onboard__btn" onClick={handleStep1}>
              Continuer <ChevronRight size={18} />
            </button>
          </div>
        )}

        {/* ─── Step 2 : CGU ─── */}
        {step === 2 && (
          <div className="onboard__content">
            <div className="onboard__badge">
              <Shield size={16} />
              <span>ÉTAPE 2/4</span>
            </div>
            <h1 className="onboard__title">Conditions d'utilisation</h1>
            <p className="onboard__desc">Prenez un instant pour lire nos conditions</p>

            <div className="onboard__terms">
              <article>
                <h4>1. Objet</h4>
                <p>Les présentes CGU régissent l'accès et l'usage des services numériques Brainet, incluant le réseau social, la messagerie et les fonctionnalités associées.</p>

                <h4>2. Compte & Sécurité</h4>
                <p>Vous vous engagez à fournir des informations exactes et à maintenir la confidentialité de vos identifiants.</p>

                <h4>3. Règles de conduite</h4>
                <p>Ne pas porter atteinte aux droits de tiers, harceler, usurper l'identité d'autrui ou introduire des virus.</p>

                <h4>4. Contenus publiés</h4>
                <p>Vous conservez vos droits sur vos contenus. Vous accordez une licence à l'Éditeur pour l'hébergement et la diffusion.</p>

                <h4>5. Données personnelles</h4>
                <p>Vos données sont traitées conformément à notre politique de confidentialité. Vous disposez d'un droit d'accès, de rectification et de suppression.</p>
              </article>
            </div>

            <button className="onboard__btn" onClick={() => goToStep(3)}>
              J'accepte les conditions <CheckCircle size={18} />
            </button>
          </div>
        )}

        {/* ─── Step 3 : Pseudo ─── */}
        {step === 3 && (
          <div className="onboard__content">
            <div className="onboard__badge">
              <AtSign size={16} />
              <span>ÉTAPE 3/4</span>
            </div>
            <h1 className="onboard__title">Votre identité unique</h1>
            <p className="onboard__desc">Choisissez un pseudo qui vous ressemble</p>

            <div className="onboard__fields">
              <div className="onboard__field">
                <label>Pseudo</label>
                <div className="onboard__pseudo-wrap">
                  <span className="onboard__pseudo-at">@</span>
                  <input
                    type="text"
                    value={pseudo}
                    onChange={handlePseudoChange}
                    placeholder="votre.pseudo"
                    autoComplete="off"
                    spellCheck="false"
                  />
                  {pseudoStatus === 'available' && <CheckCircle size={18} className="onboard__pseudo-ic onboard__pseudo-ic--ok" />}
                  {pseudoStatus === 'taken' && <XCircle size={18} className="onboard__pseudo-ic onboard__pseudo-ic--err" />}
                </div>
                {pseudoStatus && pseudoStatus !== 'checking' && (
                  <div className={`onboard__pseudo-fb ${pseudoStatus === 'available' ? 'ok' : 'err'}`}>
                    {pseudoStatus === 'available' ? <><CheckCircle size={12} /> {pseudoMessage}</> : <><XCircle size={12} /> {pseudoMessage}</>}
                  </div>
                )}
                {pseudoStatus === 'checking' && (
                  <div className="onboard__pseudo-fb checking">
                    <span className="onboard__spinner" /> {pseudoMessage}
                  </div>
                )}
              </div>
            </div>

            <button className="onboard__btn" onClick={handleStep3} disabled={pseudoStatus !== 'available'}>
              Continuer <ArrowRight size={18} />
            </button>
            <button className="onboard__btn onboard__btn--skip" onClick={() => goToStep(4)} style={{ marginTop: 12, background: 'transparent', color: '#536471', boxShadow: 'none' }}>
              Passer <ArrowRight size={16} />
            </button>
          </div>
        )}

        {/* ─── Step 4 : Bienvenue ─── */}
        {step === 4 && (
          <div className="onboard__welcome">
            <img src="/blo.png" alt="Brainet" className="onboard__welcome-logo" />
            <h1 className="onboard__welcome-title">Bienvenue dans Brainet</h1>
            <p className="onboard__welcome-sub">dans l'écosystème <strong>Horyzons</strong></p>
            {pseudo && <div className="onboard__welcome-pseudo">@{pseudo}</div>}
          </div>
        )}
      </div>

      <div className="onboard__brand">
        <img src="/blo.png" alt="Brainet" /> Brainet — Réseau social professionnel
      </div>
    </div>
  );
};

export default Onboarding;