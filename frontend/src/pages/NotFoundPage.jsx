import { useNavigate } from 'react-router-dom';
import { Home } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar.jsx';
import { Page } from '../components/layout/Page.jsx';
import { Button } from '../components/ui/Button.jsx';
import { LetterCircle } from '../components/game/LetterCircle.jsx';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <>
      <TopBar />
      <Page className="flex flex-col items-center justify-center gap-6 text-center">
        <LetterCircle letter="?" />
        <h1 className="font-display text-3xl font-black">Page not found</h1>
        <p className="text-slate-400">This page doesn't start with any letter we know.</p>
        <Button icon={Home} onClick={() => navigate('/')}>
          Back home
        </Button>
      </Page>
    </>
  );
}
