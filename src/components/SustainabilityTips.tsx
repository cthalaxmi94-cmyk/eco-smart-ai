import React, { useState } from 'react';
import { BookOpen, CheckCircle2, XCircle, RotateCcw, Award } from 'lucide-react';
import { EDUCATION_MODULES, SUSTAINABILITY_QUIZ } from '../data/defaults';
import { loadQuizBestScore, saveQuizBestScore } from '../services/storage';
import { AppSettings } from '../types';

interface SustainabilityTipsProps {
  settings: AppSettings;
  primaryColor: string;
}

export const SustainabilityTips: React.FC<SustainabilityTipsProps> = ({ settings, primaryColor }) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [bestScore, setBestScore] = useState<number | null>(() => loadQuizBestScore());

  const correctCount = SUSTAINABILITY_QUIZ.reduce((acc, q) => {
    return acc + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmitQuiz = () => {
    setSubmitted(true);
    if (bestScore === null || correctCount > bestScore) {
      setBestScore(correctCount);
      saveQuizBestScore(correctCount);
    }
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sustainability Education &amp; Tips</h1>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">
          Learn practical waste segregation principles, the 3Rs hierarchy, plastic pollution mitigation, and e-waste safety, then test your knowledge with the interactive quiz.
        </p>
      </div>

      {/* Education Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {EDUCATION_MODULES.map((mod) => (
          <div key={mod.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">{mod.title}</h2>
            </div>
            <p className="text-sm text-slate-600">{mod.summary}</p>
            <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-700 pt-1">
              {mod.points.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* User Configured Tips */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Everyday Environmental Protection Tips</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {settings.sustainabilityTips.map((tip, idx) => (
            <div key={idx} className="p-3.5 rounded-lg bg-emerald-50/50 border border-emerald-200/70 text-sm text-slate-700">
              <span className="font-mono text-xs font-semibold text-emerald-800 mr-2 tabular-nums">
                0{idx + 1}.
              </span>
              {tip}
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Sustainability Quiz */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Interactive Sustainability Quiz</h2>
            <p className="text-xs text-slate-500">
              Answer all {SUSTAINABILITY_QUIZ.length} questions and submit to check your score.
            </p>
          </div>
          {bestScore !== null && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg tabular-nums">
              <Award className="w-4 h-4" />
              Best Score: {bestScore} / {SUSTAINABILITY_QUIZ.length}
            </div>
          )}
        </div>

        <div className="space-y-5">
          {SUSTAINABILITY_QUIZ.map((q, qIdx) => {
            const chosen = selectedAnswers[q.id];
            return (
              <div key={q.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-emerald-800 font-medium">
                  <span>Question {qIdx + 1} · {q.topic}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{q.question}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = chosen === optIdx;
                    const isCorrect = q.correctIndex === optIdx;
                    let borderClass = 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700';

                    if (submitted) {
                      if (isCorrect) {
                        borderClass = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                      } else if (isSelected && !isCorrect) {
                        borderClass = 'border-red-400 bg-red-50 text-red-900';
                      }
                    } else if (isSelected) {
                      borderClass = 'border-emerald-700 bg-emerald-50/70 text-emerald-950 font-medium';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectOption(q.id, optIdx)}
                        className={`text-left px-3.5 py-2.5 text-sm border rounded-lg transition-colors flex items-center justify-between gap-2 cursor-pointer ${borderClass}`}
                      >
                        <span>{opt}</span>
                        {submitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
                        {submitted && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-red-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5 border border-slate-200/70">
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {submitted ? (
            <div className="text-sm font-semibold text-slate-900 tabular-nums">
              Your Score: {correctCount} / {SUSTAINABILITY_QUIZ.length} (
              {Math.round((correctCount / SUSTAINABILITY_QUIZ.length) * 100)}%)
            </div>
          ) : (
            <p className="text-xs text-slate-500 tabular-nums">
              Answered {Object.keys(selectedAnswers).length} of {SUSTAINABILITY_QUIZ.length} questions
            </p>
          )}

          <div className="flex items-center gap-2">
            {submitted ? (
              <button
                onClick={handleResetQuiz}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Retake Quiz
              </button>
            ) : (
              <button
                onClick={handleSubmitQuiz}
                disabled={Object.keys(selectedAnswers).length < SUSTAINABILITY_QUIZ.length}
                style={{
                  backgroundColor:
                    Object.keys(selectedAnswers).length < SUSTAINABILITY_QUIZ.length ? undefined : primaryColor,
                }}
                className="px-4 py-2 text-sm font-semibold text-white rounded-lg disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
              >
                Submit Quiz
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
