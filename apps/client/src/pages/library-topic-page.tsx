import { useParams } from 'react-router-dom';

import {
  AiModeView,
  LibraryTopicError,
  LibraryTopicLoading,
  QuizModeView,
  ReadModeView,
} from '@/features/library/library-topic-views';
import { useLibraryTopicPage } from '@/features/library/use-library-topic-page';

export function LibraryTopicPage() {
  const { slug } = useParams<{ slug: string }>();
  return <LibraryTopicContent key={slug ?? 'missing'} slug={slug} />;
}

function LibraryTopicContent({ slug }: { slug: string | undefined }) {
  const page = useLibraryTopicPage(slug);

  if (page.topic.isPending) {
    return <LibraryTopicLoading />;
  }

  if (page.topic.isError) {
    return <LibraryTopicError onRetry={() => void page.topic.refetch()} />;
  }

  if (!page.topic.data) {
    return null;
  }

  const detail = page.topic.data;

  if (page.mode === 'quiz') {
    return <QuizModeView page={page} detail={detail} />;
  }

  if (page.mode === 'ai') {
    return <AiModeView page={page} detail={detail} />;
  }

  return <ReadModeView page={page} detail={detail} />;
}
