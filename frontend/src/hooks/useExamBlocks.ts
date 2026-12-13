import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api';
import type { ExamBlock } from '@/types/exam';

import { useAuthStore } from '@/store/auth';

export function useExamBlocks(enabled = true, basePath = '/exams') {
  const userId = useAuthStore((state) => state.user?.id);
  return useQuery({
    queryKey: ['exam-blocks', basePath, userId],
    queryFn: () => apiGet<ExamBlock[]>(`${basePath}/blocks`),
    enabled,
    refetchOnMount: 'always',
    refetchInterval: 30000,
  });
}
