import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import './ResultCover.css';

type ResultCoverProps = {
  title: string;
  modeLabel?: string;
  score: number;
  correct: number;
  total: number;
};

export function ResultCover({ title, modeLabel, score, correct, total }: ResultCoverProps) {
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Nama belum tersedia';
  const [params] = useSearchParams();
  const details = new URLSearchParams(params);
  details.set('tampilan', 'rincian');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} className="result-cover" aria-labelledby="result-title" onCancel={(event) => event.preventDefault()}>
      <div className="result-cover-content">
        <img src="/Logo_tactical.png" alt="Tactical Education" className="result-cover-logo" />
        <h1 id="result-title">{title}{modeLabel && <span>{modeLabel}</span>}</h1>
        <p className="result-cover-name">{firstName}</p>
        <p className="result-cover-score" aria-label={`Nilai ${score}`}>{score.toLocaleString('id-ID')}</p>
        <p className="result-cover-summary">{correct} dari {total} soal benar</p>
        <Link className="result-cover-link" to={{ search: details.toString() }}>Lihat rincian <ArrowRight aria-hidden="true" /></Link>
      </div>
    </dialog>
  );
}
