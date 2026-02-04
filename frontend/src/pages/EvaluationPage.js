import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
    ArrowLeft,
    Award,
    CheckCircle,
    AlertCircle,
    Clock,
    Zap,
    ChevronRight,
    ShieldCheck,
    Star
} from 'lucide-react';
import './EvaluationPage.css';
import { feedbackService } from '../services/feedbackService';

const EvaluationPage = () => {
    const { enrollmentId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { type, dayNumber } = location.state || { type: 'evaluation', dayNumber: 7 };

    const [evaluation, setEvaluation] = useState(null);
    const [loading, setLoading] = useState(true);
    const [answers, setAnswers] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [result, setResult] = useState(null);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

    useEffect(() => {
        fetchEvaluation();
    }, [enrollmentId]);

    const fetchEvaluation = async () => {
        try {
            let response;
            if (type === 'exam') {
                // Fetch final exam
                const enrollRes = await axios.get(`/students/enrollment/${enrollmentId}`);
                response = await axios.get(`/exams/course/${enrollRes.data.course_id}`);
            } else {
                // Fetch weekly evaluation
                const enrollRes = await axios.get(`/students/enrollment/${enrollmentId}`);
                response = await axios.get(`/evaluations/course/${enrollRes.data.course_id}/day/${dayNumber}`);
            }
            setEvaluation(response.data);
        } catch (error) {
            console.error('Erreur lors de la récupération de l\'évaluation:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAnswer = (questionIndex, optionIndex) => {
        setAnswers({
            ...answers,
            [questionIndex]: optionIndex
        });
    };

    const submitEvaluation = async () => {
        try {
            const answerArray = Object.keys(answers).sort().map(key => answers[key]);
            let response;
            if (type === 'exam') {
                response = await axios.post('/exams/submit', {
                    enrollmentId,
                    finalExamId: evaluation.id,
                    answers: answerArray
                });
            } else {
                response = await axios.post('/evaluations/submit', {
                    enrollmentId,
                    evaluationId: evaluation.id,
                    answers: answerArray
                });
            }
            setResult(response.data);
            setSubmitted(true);

            if (response.data.grade >= 80 || (response.data.score / response.data.total_questions) >= 0.8) {
                feedbackService.success();
                // Passer au jour suivant
                await axios.post(`/modules/enrollment/${enrollmentId}/complete`);
            }
        } catch (error) {
            console.error('Erreur lors de la soumission:', error);
        }
    };

    if (loading) {
        return (
            <div className="eval-loading">
                <div className="spinner"></div>
                <p>Préparation du protocole d'évaluation...</p>
            </div>
        );
    }

    if (!evaluation) {
        return (
            <div className="eval-error">
                <AlertCircle size={48} color="#ef4444" />
                <h2>Évaluation non disponible</h2>
                <p>L'évaluation pour ce jour n'a pas encore été générée ou n'existe pas.</p>
                <button onClick={() => navigate('/dashboard')}>RETOUR AU TABLEAU DE BORD</button>
            </div>
        );
    }

    const questions = evaluation.questions || [];
    const currentQuestion = questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

    if (submitted) {
        const passed = result.grade >= 80;
        return (
            <div className="eval-result-container">
                <div className={`eval-result-card ${passed ? 'passed' : 'failed'}`}>
                    <div className="result-icon-wrapper">
                        {passed ? <ShieldCheck size={80} /> : <AlertCircle size={80} />}
                    </div>
                    <h2>{passed ? 'Validation Élite Confirmée' : 'Critères de Validation non atteints'}</h2>

                    <div className="result-stats">
                        <div className="stat-box">
                            <span className="label">SCORE FINAL</span>
                            <span className="value">{Math.round(result.grade)}%</span>
                        </div>
                        <div className="stat-divider"></div>
                        <div className="stat-box">
                            <span className="label">STATUS</span>
                            <span className="value">{passed ? 'ACCRÉDITÉ' : 'À REVOIR'}</span>
                        </div>
                    </div>

                    <p className="result-message">
                        {passed
                            ? `Félicitations ! Vous avez validé votre parcours avec brio. Vos compétences sont désormais certifiées par l'algorithme Brainet.`
                            : 'Votre performance actuelle ne remplit pas les exigences de certification. Nous vous invitons à consolider vos acquis avant une nouvelle tentative.'}
                    </p>

                    <div className="result-actions">
                        <button className="primary-eval-btn" onClick={() => navigate('/dashboard')}>
                            ACCÉDER AU TABLEAU DE BORD
                        </button>
                        {!passed && (
                            <button className="secondary-eval-btn" onClick={() => window.location.reload()}>
                                RETENTER LE PROTOCOLE
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="evaluation-page-container">
            <header className="eval-header">
                <button className="back-btn" onClick={() => navigate(-1)}>
                    <ArrowLeft size={16} />
                    <span>QUITTER</span>
                </button>
                <div className="eval-title-stack">
                    <h1>{type === 'exam' ? 'EXAMEN FINAL D\'ACCRÉDITATION' : `ÉVALUATION HEBDOMADAIRE - JOUR ${dayNumber}`}</h1>
                    <div className="eval-meta">
                        <div className="meta-item">
                            <Clock size={13} />
                            <span>TEMPS ESTIMÉ : 20 MIN</span>
                        </div>
                        <span className="separator">•</span>
                        <div className="meta-item">
                            <Award size={13} />
                            <span>VALIDATION À 80%</span>
                        </div>
                    </div>
                </div>
            </header>

            <div className="eval-progress-container">
                <div className="progress-fill" style={{ width: `${progress}%` }}></div>
            </div>

            <main className="eval-content">
                <div className="question-card" key={currentQuestionIndex}>
                    <div className="question-header">
                        <span className="q-number">QUESTION {currentQuestionIndex + 1}/{questions.length}</span>
                        <h2 className="q-text">{currentQuestion.question}</h2>
                    </div>

                    <div className="options-grid">
                        {currentQuestion.options.map((option, idx) => (
                            <div
                                key={idx}
                                className={`option-item ${answers[currentQuestionIndex] === idx ? 'selected' : ''}`}
                                onClick={() => handleAnswer(currentQuestionIndex, idx)}
                            >
                                <div className="option-checkbox">
                                    <div className="checked-dot"></div>
                                </div>
                                <span className="option-text">{option}</span>
                            </div>
                        ))}
                    </div>

                    <footer className="eval-footer">
                        <button
                            className="prev-btn"
                            onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
                            disabled={currentQuestionIndex === 0}
                        >
                            PRÉCÉDENT
                        </button>

                        {currentQuestionIndex === questions.length - 1 ? (
                            <button
                                className="submit-btn"
                                onClick={submitEvaluation}
                                disabled={Object.keys(answers).length < questions.length}
                            >
                                <span>SOUMETTRE L'ÉVALUATION</span>
                                <Zap size={18} fill="white" />
                            </button>
                        ) : (
                            <button
                                className="next-btn"
                                onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                            >
                                <span>SUIVANT</span>
                                <ChevronRight size={20} />
                            </button>
                        )}
                    </footer>
                </div>
            </main>
        </div>
    );
};

export default EvaluationPage;
