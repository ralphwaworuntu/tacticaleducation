import { PageHeader } from '@/components/common/PageHeader';
import { ExamBlockSettings } from '@/components/dashboard/ExamBlockSettings';

export function MentorExamControlPage() {
  return (
    <section className="page-shell">
      <PageHeader
        variant="panel"
        eyebrow="Mentor"
        title="Kontrol Ujian"
        description="Atur blokir saat siswa meninggalkan layar penuh selama pengerjaan."
      />
      <ExamBlockSettings portal="mentor" />
    </section>
  );
}
