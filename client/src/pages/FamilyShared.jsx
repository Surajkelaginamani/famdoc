import { useTranslation } from 'react-i18next';
import { DocumentBrowser } from '../components/DocumentBrowser.jsx';
import { IncomingAccessRequests } from '../components/IncomingAccessRequests.jsx';

export function FamilyShared() {
  const { t } = useTranslation();
  return (
    <>
      <div className="mx-auto max-w-5xl px-3 pt-4 sm:px-4">
        <IncomingAccessRequests />
      </div>
      <DocumentBrowser title={t('documents.familyTitle')} defaultScope="family" />
    </>
  );
}
