import { useTranslation } from 'react-i18next';
import { DocumentBrowser } from '../components/DocumentBrowser.jsx';

export function MyDocuments() {
  const { t } = useTranslation();
  return <DocumentBrowser title={t('documents.myTitle')} defaultScope="mine" showTrashTab />;
}
